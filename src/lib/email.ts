import nodemailer, { type Transporter } from "nodemailer";

export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

export interface EmailSendResult {
  sent: boolean;
  provider: "smtp" | "ethereal" | "console";
  messageId?: string;
  previewUrl?: string;
  error?: string;
}

declare global {
  // eslint-disable-next-line no-var
  var _smtpTransporter: Transporter | undefined;
  // eslint-disable-next-line no-var
  var _etherealTransporter:
    | { transporter: Transporter; user: string; pass: string }
    | undefined;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

function getSmtpTransporter(): Transporter {
  if (global._smtpTransporter) return global._smtpTransporter;

  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE === "true" || port === 465;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST!.trim(),
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER!.trim(),
      pass: process.env.SMTP_PASS!.trim(),
    },
  });

  if (process.env.NODE_ENV !== "production") {
    global._smtpTransporter = transporter;
  }
  return transporter;
}

async function getEtherealTransporter() {
  if (global._etherealTransporter) return global._etherealTransporter;

  const account = await nodemailer.createTestAccount();
  const transporter = nodemailer.createTransport({
    host: account.smtp.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
    auth: {
      user: account.user,
      pass: account.pass,
    },
  });

  global._etherealTransporter = {
    transporter,
    user: account.user,
    pass: account.pass,
  };
  return global._etherealTransporter;
}

/**
 * Sends an email via Nodemailer:
 * 1. If SMTP_HOST / SMTP_USER / SMTP_PASS are set (e.g. Gmail App Password, Brevo, Mailtrap), sends via real SMTP.
 * 2. Otherwise in development, automatically uses a free Ethereal Email test inbox and logs a clickable preview URL.
 * 3. If offline / Ethereal fails, falls back safely to console logging.
 */
export async function sendEmail(payload: EmailPayload): Promise<EmailSendResult> {
  const from =
    process.env.EMAIL_FROM?.trim() ||
    process.env.SMTP_USER?.trim() ||
    "noreply@scrimforge.gg";

  if (isSmtpConfigured()) {
    try {
      const transporter = getSmtpTransporter();
      const info = await transporter.sendMail({
        from: `"SCRIMFORGE" <${from}>`,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
        ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
      });
      return {
        sent: true,
        provider: "smtp",
        messageId: info.messageId,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[EMAIL-SMTP-ERROR]", msg);
      return {
        sent: false,
        provider: "smtp",
        error: msg,
      };
    }
  }

  // Zero-config free inbox preview for local development (https://ethereal.email)
  if (process.env.NODE_ENV !== "production") {
    try {
      const { transporter, user } = await getEtherealTransporter();
      const info = await transporter.sendMail({
        from: `"SCRIMFORGE" <${user}>`,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
        ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
      });
      const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
      console.info(
        `[EMAIL-ETHEREAL] To: ${payload.to} | Subject: ${payload.subject}\n` +
          (previewUrl ? `Preview Inbox URL: ${previewUrl}\n` : "") +
          `${payload.text}`
      );
      return {
        sent: true,
        provider: "ethereal",
        messageId: info.messageId,
        previewUrl,
      };
    } catch (err) {
      console.warn(
        "[EMAIL-ETHEREAL-FALLBACK] Could not reach Ethereal SMTP; logging to console.",
        err instanceof Error ? err.message : err
      );
    }
  }

  console.info(
    `[EMAIL-DEV] To: ${payload.to} | Subject: ${payload.subject}\n${payload.text}`
  );
  return {
    sent: false,
    provider: "console",
  };
}

const LOCAL_HOST_RE = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const SAFE_HOST_RE = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/;

function getOriginFromRequest(request?: Request): string | null {
  if (!request) return null;

  const rawHost =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim() ||
    "";

  if (rawHost && SAFE_HOST_RE.test(rawHost)) {
    const rawProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    const proto =
      rawProto === "http" || rawProto === "https"
        ? rawProto
        : LOCAL_HOST_RE.test(rawHost)
        ? "http"
        : "https";
    return `${proto}://${rawHost}`;
  }

  try {
    const parsed = new URL(request.url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin;
    }
  } catch {
    // ignore malformed URL
  }
  return null;
}

function getConfiguredNonLocalOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (!configured) return null;
  try {
    const parsed = new URL(configured);
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      !LOCAL_HOST_RE.test(parsed.host)
    ) {
      return parsed.origin;
    }
  } catch {
    // ignore invalid URL
  }
  return null;
}

/**
 * Resolves the public app base URL automatically:
 * 1. Explicit non-localhost NEXT_PUBLIC_APP_URL (safest in production).
 * 2. Live request domain via x-forwarded-host / host / x-forwarded-proto (works on any domain or port).
 * 3. Platform env vars (VERCEL_PROJECT_PRODUCTION_URL / VERCEL_URL).
 * 4. Configured NEXT_PUBLIC_APP_URL (e.g. localhost) or http://localhost:3000.
 */
export function buildAppUrl(path: string, request?: Request): string {
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const vercelPreview = process.env.VERCEL_URL?.trim();
  const envOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");

  const base =
    getConfiguredNonLocalOrigin() ||
    getOriginFromRequest(request) ||
    (vercelProd ? `https://${vercelProd.replace(/\/$/, "")}` : "") ||
    (vercelPreview ? `https://${vercelPreview.replace(/\/$/, "")}` : "") ||
    envOrigin ||
    "http://localhost:3000";

  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#07080d;font-family:Inter,Arial,sans-serif;color:#f4f7fb;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#07080d;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#10141e;border:1px solid rgba(255,255,255,0.1);border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:24px 28px;border-bottom:1px solid rgba(255,255,255,0.08);background-color:#0b0e15;">
                <span style="font-size:22px;font-weight:800;letter-spacing:2px;color:#ffffff;">SCRIM<span style="color:#00ff88;">FORGE</span></span>
                <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#98a2b3;margin-top:4px;">Free Fire Scrim &amp; Tournament Platform</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h1 style="margin:0 0 12px;font-size:22px;color:#ffffff;">${escapeHtml(title)}</h1>
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;border-top:1px solid rgba(255,255,255,0.08);font-size:12px;color:#667085;">
                If you did not request this email, you can safely ignore it.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildVerificationEmailHtml(name: string, verifyUrl: string): string {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(verifyUrl);
  return wrapEmailLayout(
    "Verify your email address",
    `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#cbd5e1;">
      Welcome to the arena, <strong style="color:#ffffff;">${safeName}</strong>! Click the button below to verify your email address and activate your player profile.
    </p>
    <p style="margin:24px 0;">
      <a href="${safeUrl}" style="display:inline-block;background-color:#00ff88;color:#07080d;font-weight:700;font-size:14px;text-decoration:none;padding:12px 24px;border-radius:10px;">
        Verify Email Address
      </a>
    </p>
    <p style="margin:16px 0 6px;font-size:12px;color:#98a2b3;">
      This verification link expires in <strong>24 hours</strong>. Or copy and paste this URL into your browser:
    </p>
    <p style="margin:0;font-size:12px;word-break:break-all;color:#38bdf8;">
      <a href="${safeUrl}" style="color:#38bdf8;text-decoration:underline;">${safeUrl}</a>
    </p>`
  );
}

export function buildPasswordResetEmailHtml(name: string, resetUrl: string): string {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(resetUrl);
  return wrapEmailLayout(
    "Reset your password",
    `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#cbd5e1;">
      Hi <strong style="color:#ffffff;">${safeName}</strong>, we received a request to reset your SCRIMFORGE password. Click below to choose a new password.
    </p>
    <p style="margin:24px 0;">
      <a href="${safeUrl}" style="display:inline-block;background-color:#00b4ff;color:#07080d;font-weight:700;font-size:14px;text-decoration:none;padding:12px 24px;border-radius:10px;">
        Reset Password
      </a>
    </p>
    <p style="margin:16px 0 6px;font-size:12px;color:#98a2b3;">
      This link expires in <strong>1 hour</strong>. Or open:
    </p>
    <p style="margin:0;font-size:12px;word-break:break-all;color:#38bdf8;">
      <a href="${safeUrl}" style="color:#38bdf8;text-decoration:underline;">${safeUrl}</a>
    </p>`
  );
}

export function buildContactEmailHtml(
  name: string,
  email: string,
  subject: string,
  message: string
): string {
  return wrapEmailLayout(
    `New Support Message: ${subject}`,
    `<p style="margin:0 0 12px;font-size:14px;color:#cbd5e1;">
      <strong>From:</strong> ${escapeHtml(name)} (&lt;${escapeHtml(email)}&gt;)
    </p>
    <div style="background-color:#0b0e15;border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:16px;font-size:14px;line-height:1.6;color:#f4f7fb;white-space:pre-wrap;">${escapeHtml(message)}</div>`
  );
}
