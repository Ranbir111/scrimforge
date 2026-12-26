import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { USER_ROLES } from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { escapeRegex, getClientIp, isValidObjectId } from "@/lib/security";
import { User } from "@/models/User";
import { recordAudit } from "@/services/audit";

export async function GET(request: NextRequest) {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const role = searchParams.get("role") || "all";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 20)));

    const filter: Record<string, unknown> = {};
    if (role !== "all") filter.role = role;
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { fullName: rx },
        { username: rx },
        { email: rx },
        { freeFireIgn: rx },
        { freeFireUid: rx },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .populate("activeTeamId", "name tag teamCode")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return ok({
      users: users.map((u) => ({
        id: u._id.toString(),
        fullName: u.fullName,
        username: u.username,
        email: u.email,
        phone: u.phone,
        freeFireIgn: u.freeFireIgn,
        freeFireUid: u.freeFireUid,
        role: u.role,
        emailVerified: u.emailVerified,
        isActive: u.isActive,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
        team: u.activeTeamId
          ? {
              id: (u.activeTeamId as unknown as { _id: { toString(): string } })._id.toString(),
              name: (u.activeTeamId as unknown as { name: string }).name,
              tag: (u.activeTeamId as unknown as { tag: string }).tag,
            }
          : null,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireRole(["admin"]);
    const body = await parseSafeJson<{
      userId?: string;
      isActive?: boolean;
      role?: string;
      emailVerified?: boolean;
    }>(request);

    if (!body.userId || !isValidObjectId(body.userId)) {
      return fail("Invalid user ID.", 400);
    }

    await connectDB();
    const target = await User.findById(body.userId);
    if (!target) return fail("User not found.", 404);

    if (target._id.toString() === admin._id.toString() && body.isActive === false) {
      return fail("You cannot suspend your own administrator account.", 400);
    }

    const prev = { isActive: target.isActive, role: target.role };

    if (typeof body.isActive === "boolean") {
      target.isActive = body.isActive;
      if (!body.isActive) {
        target.tokenVersion = (target.tokenVersion ?? 0) + 1;
      }
    }
    if (
      body.role &&
      (USER_ROLES as readonly string[]).includes(body.role)
    ) {
      target.role = body.role as typeof target.role;
      target.tokenVersion = (target.tokenVersion ?? 0) + 1;
    }
    if (typeof body.emailVerified === "boolean") {
      target.emailVerified = body.emailVerified;
    }

    await target.save();
    await recordAudit({
      action: "user_updated_by_admin",
      entityType: "user",
      entityId: target._id.toString(),
      actor: admin,
      previousData: prev,
      newData: { isActive: target.isActive, role: target.role },
      ipAddress: getClientIp(request),
    });

    return ok({
      user: {
        id: target._id.toString(),
        isActive: target.isActive,
        role: target.role,
        emailVerified: target.emailVerified,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

