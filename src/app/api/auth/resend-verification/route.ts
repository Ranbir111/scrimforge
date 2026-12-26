import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import {
  buildAppUrl,
  buildVerificationEmailHtml,
  sendEmail,
} from "@/lib/email";
import {
  checkRateLimit,
  generateSecureToken,
  sha256,
} from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();

    if (user.emailVerified) {
      return ok({
        alreadyVerified: true,
        message: "Your email address is already verified.",
      });
    }

    // Cooldown: max 1 request per minute, 5 per 15 minutes
    const cooldown = checkRateLimit(
      `verify_resend_cd:${user._id.toString()}`,
      1,
      60 * 1000
    );
    if (!cooldown.allowed) {
      const waitSec = Math.max(1, Math.ceil((cooldown.resetAt - Date.now()) / 1000));
      return fail(
        `Please wait ${waitSec}s before requesting another verification email.`,
        429
      );
    }

    const rl = checkRateLimit(
      `verify_resend:${user._id.toString()}`,
      5,
      15 * 60 * 1000
    );
    if (!rl.allowed) {
      return fail(
        "Too many verification email requests. Please try again in 15 minutes.",
        429
      );
    }

    await connectDB();

    const verifyToken = generateSecureToken(32);
    user.emailVerifyTokenHash = sha256(verifyToken);
    user.emailVerifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const verifyUrl = buildAppUrl(`/verify-email?token=${verifyToken}`, request);
    const mailResult = await sendEmail({
      to: user.email,
      subject: "Verify your SCRIMFORGE account",
      text: `Hi ${user.fullName}, verify your SCRIMFORGE email address by visiting: ${verifyUrl}`,
      html: buildVerificationEmailHtml(user.fullName, verifyUrl),
    });

    if (mailResult.provider === "smtp" && !mailResult.sent) {
      return fail(
        "Failed to send verification email via SMTP. Check your SMTP settings in .env.local.",
        502
      );
    }

    const showDevLinks =
      process.env.NODE_ENV !== "production" &&
      process.env.DEV_AUTO_SHOW_LINKS === "true";

    return ok({
      sent: true,
      provider: mailResult.provider,
      message:
        mailResult.provider === "smtp"
          ? `Verification email sent to ${user.email}. Check your inbox (and spam folder).`
          : mailResult.provider === "ethereal"
          ? "Verification email sent to a free Ethereal test inbox (no SMTP configured yet)."
          : "Verification link logged to the server console (no SMTP configured).",
      ...(process.env.NODE_ENV !== "production" && mailResult.previewUrl
        ? { previewUrl: mailResult.previewUrl }
        : {}),
      ...(showDevLinks ? { verifyUrl } : {}),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
