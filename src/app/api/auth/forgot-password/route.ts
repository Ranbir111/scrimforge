import { NextRequest } from "next/server";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import {
  buildAppUrl,
  buildPasswordResetEmailHtml,
  sendEmail,
} from "@/lib/email";
import { checkRateLimit, generateSecureToken, getClientIp, sha256 } from "@/lib/security";
import { forgotPasswordSchema } from "@/lib/validation";
import { User } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return fail("Too many password reset requests. Try again later.", 429);
    }

    const body = await parseSafeJson(request);
    const data = forgotPasswordSchema.parse(body);

    await connectDB();
    const user = await User.findOne({ emailLower: data.email.toLowerCase() });

    let resetUrl: string | undefined;
    let previewUrl: string | undefined;
    if (user && user.isActive) {
      const token = generateSecureToken(32);
      user.passwordResetTokenHash = sha256(token);
      user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      await user.save();

      resetUrl = buildAppUrl(`/reset-password?token=${token}`, request);
      const mailResult = await sendEmail({
        to: user.email,
        subject: "Reset your SCRIMFORGE password",
        text: `Hi ${user.fullName}, reset your password within 1 hour using this link: ${resetUrl}`,
        html: buildPasswordResetEmailHtml(user.fullName, resetUrl),
      });
      previewUrl = mailResult.previewUrl;
    }

    // Always return generic success message to prevent email enumeration
    const showDevLinks =
      process.env.NODE_ENV !== "production" &&
      process.env.DEV_AUTO_SHOW_LINKS === "true";

    return ok({
      message:
        "If an account exists with that email, a password reset link has been sent.",
      ...(process.env.NODE_ENV !== "production" && previewUrl ? { previewUrl } : {}),
      ...(showDevLinks && resetUrl ? { resetUrl } : {}),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

