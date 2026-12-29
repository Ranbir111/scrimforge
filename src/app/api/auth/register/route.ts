import { NextRequest } from "next/server";
import {
  attachSessionCookie,
  createSessionToken,
  hashPassword,
  serializeUser,
} from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import {
  buildAppUrl,
  buildVerificationEmailHtml,
  sendEmail,
} from "@/lib/email";
import { checkRateLimit, generateSecureToken, getClientIp, sha256 } from "@/lib/security";
import { registerSchema } from "@/lib/validation";
import { User } from "@/models/User";
import { createNotification } from "@/services/notifications";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return fail("Too many registration attempts. Please try again later.", 429);
    }

    const body = await parseSafeJson(request);
    const data = registerSchema.parse(body);

    await connectDB();

    const usernameLower = data.username.toLowerCase();
    const emailLower = data.email.toLowerCase();

    const existing = await User.findOne({
      $or: [
        { emailLower },
        { usernameLower },
        { freeFireUid: data.freeFireUid },
      ],
    }).lean();

    if (existing) {
      if (existing.emailLower === emailLower) {
        return fail("An account with this email already exists.", 409);
      }
      if (existing.usernameLower === usernameLower) {
        return fail("This username is already taken.", 409);
      }
      return fail("This Free Fire UID is already registered to another player.", 409);
    }

    const passwordHash = await hashPassword(data.password);
    const verifyToken = generateSecureToken(32);
    const verifyTokenHash = sha256(verifyToken);

    const user = await User.create({
      fullName: data.fullName,
      username: data.username,
      usernameLower,
      email: data.email,
      emailLower,
      passwordHash,
      phone: data.phone,
      freeFireIgn: data.freeFireIgn,
      freeFireUid: data.freeFireUid,
      profileImage: data.profileImage || "",
      role: "player",
      emailVerified: false,
      emailVerifyTokenHash: verifyTokenHash,
      emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      lastLoginAt: new Date(),
    });

    await createNotification({
      userId: user._id,
      type: "welcome",
      title: "Welcome to SCRIMFORGE",
      message:
        "Your player account is ready. Create a squad or accept a team invitation to start competing in Free Fire scrims.",
      link: "/dashboard",
    });

    const verifyUrl = buildAppUrl(`/verify-email?token=${verifyToken}`, request);
    const mailResult = await sendEmail({
      to: user.email,
      subject: "Verify your SCRIMFORGE account",
      text: `Welcome ${user.fullName}! Verify your email by visiting: ${verifyUrl}`,
      html: buildVerificationEmailHtml(user.fullName, verifyUrl),
    }).catch(() => ({
      sent: false,
      provider: "console" as const,
      previewUrl: undefined,
    }));

    const token = await createSessionToken({
      sub: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    const showDevLinks =
      process.env.NODE_ENV !== "production" &&
      process.env.DEV_AUTO_SHOW_LINKS === "true";

    const isMobile = request.headers.get("x-client-platform") === "mobile";
    const response = ok(
      {
        user: serializeUser(user),
        ...(isMobile ? { token } : {}),
        emailSent: mailResult.sent,
        emailProvider: mailResult.provider,
        ...(process.env.NODE_ENV !== "production" && mailResult.previewUrl
          ? { previewUrl: mailResult.previewUrl }
          : {}),
        ...(showDevLinks ? { verifyUrl } : {}),
      },
      201
    );
    attachSessionCookie(response, token);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

