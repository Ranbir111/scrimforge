import { NextRequest } from "next/server";
import { clearSessionCookie, hashPassword } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { checkRateLimit, getClientIp, sha256 } from "@/lib/security";
import { resetPasswordSchema } from "@/lib/validation";
import { User } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`reset:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return fail("Too many reset attempts. Please try again later.", 429);
    }

    const body = await parseSafeJson(request);
    const data = resetPasswordSchema.parse(body);

    await connectDB();
    const tokenHash = sha256(data.token);

    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select("+passwordResetTokenHash +passwordResetExpires");

    if (!user) {
      return fail("Password reset link is invalid or has expired.", 400);
    }

    user.passwordHash = await hashPassword(data.password);
    user.passwordResetTokenHash = null;
    user.passwordResetExpires = null;
    // Invalidate all existing sessions on password reset
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    const response = ok({
      message: "Password updated successfully. Please sign in again.",
    });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

