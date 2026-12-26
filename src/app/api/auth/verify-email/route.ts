import { NextRequest } from "next/server";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { sha256 } from "@/lib/security";
import { User } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    const body = await parseSafeJson<{ token?: string }>(request);
    const token = body.token?.trim();
    if (!token || token.length < 16) {
      return fail("Invalid verification token.", 400);
    }

    await connectDB();
    const tokenHash = sha256(token);

    const user = await User.findOne({
      emailVerifyTokenHash: tokenHash,
      emailVerifyExpires: { $gt: new Date() },
    }).select("+emailVerifyTokenHash +emailVerifyExpires");

    if (!user) {
      return fail("Verification link is invalid or has expired.", 400);
    }

    user.emailVerified = true;
    user.emailVerifyTokenHash = null;
    user.emailVerifyExpires = null;
    await user.save();

    return ok({ verified: true, message: "Email verified successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}

