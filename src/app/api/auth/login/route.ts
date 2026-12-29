import { NextRequest } from "next/server";
import {
  attachSessionCookie,
  createSessionToken,
  serializeUser,
  verifyPassword,
} from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { loginSchema } from "@/lib/validation";
import { User } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`login:${ip}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      return fail("Too many login attempts. Please wait a few minutes.", 429);
    }

    const body = await parseSafeJson(request);
    const data = loginSchema.parse(body);

    await connectDB();

    const identifierLower = data.identifier.toLowerCase();
    const user = await User.findOne({
      $or: [{ emailLower: identifierLower }, { usernameLower: identifierLower }],
    }).select("+passwordHash");

    if (!user) {
      return fail("Invalid credentials.", 401);
    }

    if (!user.isActive) {
      return fail("This account has been suspended. Contact an administrator.", 403);
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      return fail("Invalid credentials.", 401);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = await createSessionToken({
      sub: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    });

    const isMobile = request.headers.get("x-client-platform") === "mobile";
    const response = ok({
      user: serializeUser(user),
      ...(isMobile ? { token } : {}),
    });
    attachSessionCookie(response, token);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

