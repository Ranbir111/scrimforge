import crypto from "crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { MAX_MAIN_PLAYERS, MAX_SUBSTITUTES } from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { buildAppUrl } from "@/lib/email";
import { isValidObjectId } from "@/lib/security";
import { Team } from "@/models/Team";
import { TeamInviteLink } from "@/models/TeamInviteLink";

const createLinkSchema = z.object({
  role: z.enum(["main", "substitute"]).default("main"),
  maxUses: z.number().int().min(1).max(10).default(3),
  expiresInDays: z.number().int().min(1).max(30).default(7),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid team ID.", 400);

    await connectDB();
    const team = await Team.findOne({ _id: id, status: "active" })
      .select("captainId")
      .lean();
    if (!team) return fail("Active team not found.", 404);

    if (
      team.captainId.toString() !== user._id.toString() &&
      user.role !== "admin"
    ) {
      return fail("Only the team captain can view invite links.", 403);
    }

    const now = new Date();
    // Auto-deactivate expired or exhausted links
    await TeamInviteLink.updateMany(
      {
        teamId: id,
        isActive: true,
        $or: [
          { expiresAt: { $lt: now } },
          { $expr: { $gte: ["$usesCount", "$maxUses"] } },
        ],
      },
      { $set: { isActive: false } }
    );

    const links = await TeamInviteLink.find({ teamId: id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return ok({
      links: links.map((l) => ({
        id: l._id.toString(),
        token: l.token,
        url: buildAppUrl(`/join/${l.token}`, request),
        role: l.role,
        maxUses: l.maxUses,
        usesCount: l.usesCount,
        isActive: l.isActive && l.expiresAt > now && l.usesCount < l.maxUses,
        expiresAt: l.expiresAt,
        createdAt: l.createdAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid team ID.", 400);

    const body = await parseSafeJson(request);
    const data = createLinkSchema.parse({
      role: body.role ?? "main",
      maxUses: Number(body.maxUses ?? 3),
      expiresInDays: Number(body.expiresInDays ?? 7),
    });

    await connectDB();
    const team = await Team.findOne({ _id: id, status: "active" });
    if (!team) return fail("Active team not found.", 404);

    if (
      team.captainId.toString() !== user._id.toString() &&
      user.role !== "admin"
    ) {
      return fail("Only the team captain can create invite links.", 403);
    }

    if (data.role === "main" && team.mainPlayers.length >= MAX_MAIN_PLAYERS) {
      return fail(
        `Main squad is already full (${MAX_MAIN_PLAYERS}/${MAX_MAIN_PLAYERS}). Create a substitute invite link instead.`,
        400
      );
    }

    if (data.role === "substitute" && team.substitutes.length >= MAX_SUBSTITUTES) {
      return fail(
        `Substitute slots are already full (${MAX_SUBSTITUTES}/${MAX_SUBSTITUTES}).`,
        400
      );
    }

    // Limit active links per team to avoid clutter/abuse
    const activeCount = await TeamInviteLink.countDocuments({
      teamId: team._id,
      isActive: true,
      expiresAt: { $gt: new Date() },
    });
    if (activeCount >= 10) {
      return fail(
        "Maximum of 10 active invite links reached. Revoke an unused link first.",
        400
      );
    }

    const token = crypto.randomBytes(24).toString("base64url");
    const expiresAt = new Date(
      Date.now() + data.expiresInDays * 24 * 60 * 60 * 1000
    );

    const link = await TeamInviteLink.create({
      teamId: team._id,
      createdBy: user._id,
      token,
      role: data.role,
      maxUses: data.maxUses,
      usesCount: 0,
      isActive: true,
      expiresAt,
      usedBy: [],
    });

    return ok(
      {
        link: {
          id: link._id.toString(),
          token: link.token,
          url: buildAppUrl(`/join/${link.token}`, request),
          role: link.role,
          maxUses: link.maxUses,
          usesCount: link.usesCount,
          isActive: true,
          expiresAt: link.expiresAt,
          createdAt: link.createdAt,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
