import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, type UserRole } from "./constants";
import { connectDB } from "./db";
import { User, type IUser } from "@/models/User";

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET must be set (minimum 16 characters) in production.");
    }
    return new TextEncoder().encode("dev-only-insecure-scrimforge-secret-change-me");
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  sub: string;
  role: UserRole;
  tokenVersion: number;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    role: payload.role,
    tokenVersion: payload.tokenVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    if (typeof payload.sub !== "string") return null;
    return {
      sub: payload.sub,
      role: (payload.role as UserRole) || "player",
      tokenVersion: Number(payload.tokenVersion ?? 0),
    };
  } catch {
    return null;
  }
}

export function attachSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export interface SafeUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  freeFireIgn: string;
  freeFireUid: string;
  profileImage: string;
  bio: string;
  role: UserRole;
  activeTeamId: string | null;
  emailVerified: boolean;
  isActive: boolean;
  createdAt: string;
}

export function serializeUser(user: IUser): SafeUser {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    phone: user.phone,
    freeFireIgn: user.freeFireIgn,
    freeFireUid: user.freeFireUid,
    profileImage: user.profileImage || "",
    bio: user.bio || "",
    role: user.role,
    activeTeamId: user.activeTeamId ? user.activeTeamId.toString() : null,
    emailVerified: Boolean(user.emailVerified),
    isActive: user.isActive !== false,
    createdAt: user.createdAt?.toISOString?.() ?? new Date().toISOString(),
  };
}

/**
 * Retrieves the currently authenticated user directly from MongoDB so that
 * role changes, suspensions, and tokenVersion revocations take effect immediately.
 */
export async function getCurrentUser(): Promise<IUser | null> {
  try {
    let token: string | undefined;

    // 1. Check Authorization: Bearer <token> (used by React Native mobile app)
    const headerStore = await headers();
    const authHeader = headerStore.get("authorization");
    if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
      token = authHeader.slice(7).trim();
    }

    // 2. Fallback to httpOnly session cookie (used by Web app)
    if (!token) {
      const cookieStore = await cookies();
      token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    }

    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload) return null;

    await connectDB();
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) return null;
    if ((user.tokenVersion ?? 0) !== payload.tokenVersion) return null;

    return user;
  } catch {
    return null;
  }
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function requireAuth(): Promise<IUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required.", 401);
  }
  return user;
}

export async function requireRole(allowedRoles: UserRole[]): Promise<IUser> {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    throw new AuthError("You do not have permission to perform this action.", 403);
  }
  return user;
}

