import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB, withTransaction } from "@/lib/db";
import { getClientIp, isValidObjectId } from "@/lib/security";
import { updateTeamSchema } from "@/lib/validation";
import { MatchResult } from "@/models/MatchResult";
import { Team } from "@/models/Team";
import { TeamInvitation } from "@/models/TeamInvitation";
import { TeamMembership } from "@/models/TeamMembership";
import { User } from "@/models/User";
import { recordAudit } from "@/services/audit";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return fail("Invalid team ID.", 400);
    }

    await connectDB();
    const team = await Team.findById(id)
      .populate("captainId", "username freeFireIgn profileImage")
      .populate("mainPlayers", "username freeFireIgn profileImage")
      .populate("substitutes", "username freeFireIgn profileImage")
      .lean();

    if (!team) {
      return fail("Team not found.", 404);
    }

    // Only published match results appear publicly!
    const recentResults = await MatchResult.find({
      teamId: team._id,
      status: "published",
    })
      .populate("scrimId", "name scrimCode map scoringMode")
      .populate("matchId", "matchNumber name publishedAt")
      .sort({ createdAt: -1 })
      .limit(15)
      .lean();

    return ok({
      team: {
        id: team._id.toString(),
        teamCode: team.teamCode,
        name: team.name,
        tag: team.tag,
        logo: team.logo,
        description: team.description,
        status: team.status,
        eligible: (team.mainPlayers?.length || 0) === 4,
        captain: team.captainId
          ? {
              id: (team.captainId as unknown as { _id: { toString(): string } })._id.toString(),
              username: (team.captainId as unknown as { username: string }).username,
              freeFireIgn: (team.captainId as unknown as { freeFireIgn: string }).freeFireIgn,
              profileImage: (team.captainId as unknown as { profileImage?: string }).profileImage || "",
            }
          : null,
        mainPlayers: (team.mainPlayers || []).map((p) => {
          const u = p as unknown as {
            _id: { toString(): string };
            username: string;
            freeFireIgn: string;
            profileImage?: string;
          };
          return {
            id: u._id.toString(),
            username: u.username,
            freeFireIgn: u.freeFireIgn,
            profileImage: u.profileImage || "",
          };
        }),
        substitutes: (team.substitutes || []).map((p) => {
          const u = p as unknown as {
            _id: { toString(): string };
            username: string;
            freeFireIgn: string;
            profileImage?: string;
          };
          return {
            id: u._id.toString(),
            username: u.username,
            freeFireIgn: u.freeFireIgn,
            profileImage: u.profileImage || "",
          };
        }),
        stats: team.stats,
        createdAt: team.createdAt,
      },
      recentResults: recentResults.map((r) => ({
        id: r._id.toString(),
        scrim: r.scrimId
          ? {
              id: (r.scrimId as unknown as { _id: { toString(): string } })._id.toString(),
              name: (r.scrimId as unknown as { name: string }).name,
              scrimCode: (r.scrimId as unknown as { scrimCode: string }).scrimCode,
              map: (r.scrimId as unknown as { map: string }).map,
            }
          : null,
        match: r.matchId
          ? {
              name: (r.matchId as unknown as { name: string }).name,
              matchNumber: (r.matchId as unknown as { matchNumber: number }).matchNumber,
              publishedAt: (r.matchId as unknown as { publishedAt?: Date }).publishedAt,
            }
          : null,
        placement: r.placement,
        kills: r.kills,
        placementPoints: r.placementPoints,
        killPoints: r.killPoints,
        bonusPoints: r.bonusPoints,
        deductionPoints: r.deductionPoints,
        totalPoints: r.totalPoints,
        isBooyah: r.isBooyah,
        participationStatus: r.participationStatus,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid team ID.", 400);

    const body = await parseSafeJson(request);
    const data = updateTeamSchema.parse(body);

    await connectDB();
    const team = await Team.findById(id);
    if (!team) return fail("Team not found.", 404);

    const isCaptain = team.captainId.toString() === user._id.toString();
    if (!isCaptain && user.role !== "admin") {
      return fail("Only the team captain or an administrator can edit this team.", 403);
    }

    if (data.name && data.name.toLowerCase() !== team.nameLower) {
      const dup = await Team.findOne({
        nameLower: data.name.toLowerCase(),
        status: "active",
        _id: { $ne: team._id },
      });
      if (dup) return fail("Team name is already in use.", 409);
      team.name = data.name;
      team.nameLower = data.name.toLowerCase();
    }

    if (data.tag && data.tag.toLowerCase() !== team.tagLower) {
      const dup = await Team.findOne({
        tagLower: data.tag.toLowerCase(),
        status: "active",
        _id: { $ne: team._id },
      });
      if (dup) return fail("Team tag is already in use.", 409);
      team.tag = data.tag.toUpperCase();
      team.tagLower = data.tag.toLowerCase();
    }

    if (data.description !== undefined) team.description = data.description;
    if (data.logo !== undefined) team.logo = data.logo;

    await team.save();
    await recordAudit({
      action: "team_updated",
      entityType: "team",
      entityId: team._id.toString(),
      actor: user,
      newData: { name: team.name, tag: team.tag, logo: team.logo },
      ipAddress: getClientIp(request),
    });

    return ok({
      team: {
        id: team._id.toString(),
        name: team.name,
        tag: team.tag,
        logo: team.logo,
        description: team.description,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid team ID.", 400);

    await withTransaction(async (session) => {
      const teamQuery = Team.findById(id);
      if (session) teamQuery.session(session);
      const team = await teamQuery;
      if (!team) {
        throw Object.assign(new Error("Team not found."), { status: 404 });
      }

      const isCaptain = team.captainId.toString() === user._id.toString();
      if (!isCaptain && user.role !== "admin") {
        throw Object.assign(
          new Error("Only the team captain or admin can disband this team."),
          { status: 403 }
        );
      }

      const allMembers = Array.from(
        new Set([
          team.captainId.toString(),
          ...team.mainPlayers.map((m) => m.toString()),
          ...team.substitutes.map((s) => s.toString()),
        ])
      );

      team.status = "disbanded";
      await team.save(session ? { session } : undefined);

      await User.updateMany(
        { _id: { $in: allMembers }, activeTeamId: team._id },
        { $set: { activeTeamId: null } },
        session ? { session } : undefined
      );

      await User.updateOne(
        { _id: team.captainId, role: "captain" },
        { $set: { role: "player" } },
        session ? { session } : undefined
      );

      await TeamMembership.updateMany(
        { teamId: team._id, status: "active" },
        { $set: { status: "disbanded", leftAt: new Date(), reason: "Team disbanded" } },
        session ? { session } : undefined
      );

      await TeamInvitation.updateMany(
        { teamId: team._id, status: "pending" },
        { $set: { status: "cancelled", respondedAt: new Date() } },
        session ? { session } : undefined
      );

      await recordAudit(
        {
          action: "team_disbanded",
          entityType: "team",
          entityId: team._id.toString(),
          actor: user,
          ipAddress: getClientIp(request),
        },
        session
      );
    });

    return ok({ disbanded: true });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof (error as { status: unknown }).status === "number"
    ) {
      return fail(
        error instanceof Error ? error.message : "Failed",
        (error as { status: number }).status
      );
    }
    return handleApiError(error);
  }
}

