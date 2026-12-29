import { NextRequest } from "next/server";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { normalizeScoringConfig } from "@/lib/scoring";
import { getClientIp, isValidObjectId } from "@/lib/security";
import { updateScrimSchema } from "@/lib/validation";
import { Match } from "@/models/Match";
import { PointTable } from "@/models/PointTable";
import { Scrim } from "@/models/Scrim";
import { ScrimRegistration } from "@/models/ScrimRegistration";
import { recordAudit } from "@/services/audit";
import { syncScrimLifecycle } from "@/services/scrim-lifecycle";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid scrim ID.", 400);

    await connectDB();
    const user = await getCurrentUser();
    const isAdmin = user?.role === "admin";

    const scrim = await Scrim.findById(id).lean();
    if (!scrim) return fail("Scrim not found.", 404);
    if (scrim.status === "draft" && !isAdmin) {
      return fail("Scrim not found.", 404);
    }

    const lifecycle = await syncScrimLifecycle(scrim);
    const effectiveStatus = lifecycle.status;
    const effectiveCancelReason = lifecycle.cancellationReason;
    const effectiveCancelledAt = lifecycle.cancelledAt;

    // Explicitly exclude private room credentials
    const [matches, registrations, approvedCount, pendingCount, overallTable, matchTables] =
      await Promise.all([
        Match.find({ scrimId: scrim._id })
          .select("-roomId -roomPassword -roomInstructions")
          .sort({ matchNumber: 1 })
          .lean(),
        ScrimRegistration.find({
          scrimId: scrim._id,
          status: "approved",
        })
          .select("teamId status rosterSnapshot reviewedAt createdAt")
          .sort({ reviewedAt: 1, createdAt: 1 })
          .lean(),
        ScrimRegistration.countDocuments({
          scrimId: scrim._id,
          status: "approved",
        }),
        ScrimRegistration.countDocuments({
          scrimId: scrim._id,
          status: "pending",
        }),
        PointTable.findOne({
          scrimId: scrim._id,
          scope: "overall",
          isCurrent: true,
          status: "published",
        }).lean(),
        PointTable.find({
          scrimId: scrim._id,
          scope: "match",
          isCurrent: true,
          status: "published",
        })
          .sort({ publishedAt: 1 })
          .lean(),
      ]);

    let myRegistration = null;
    if (user?.activeTeamId) {
      const reg = await ScrimRegistration.findOne({
        scrimId: scrim._id,
        teamId: user.activeTeamId,
      }).lean();
      if (reg) {
        myRegistration = {
          id: reg._id.toString(),
          teamId: reg.teamId.toString(),
          status: reg.status,
          reviewNote: reg.reviewNote,
          rosterSnapshot: reg.rosterSnapshot,
          createdAt: reg.createdAt,
        };
      }
    }

    const matchTableMap = new Map<string, typeof matchTables[number]>();
    for (const mt of matchTables) {
      if (mt.matchId) matchTableMap.set(mt.matchId.toString(), mt);
    }

    return ok({
      scrim: {
        id: scrim._id.toString(),
        scrimCode: scrim.scrimCode,
        name: scrim.name,
        description: scrim.description,
        game: scrim.game,
        mode: scrim.mode,
        map: scrim.map,
        date: scrim.date,
        registrationDeadline: scrim.registrationDeadline,
        matchStartTime: scrim.matchStartTime,
        numberOfMatches: scrim.numberOfMatches,
        minTeamSlots: scrim.minTeamSlots || 2,
        maxTeamSlots: scrim.maxTeamSlots,
        approvedCount,
        pendingCount,
        availableSlots: Math.max(0, scrim.maxTeamSlots - approvedCount),
        entryFee: scrim.entryFee,
        prizePool: scrim.prizePool,
        rules: scrim.rules,
        status: effectiveStatus,
        startMode: scrim.startMode || "auto",
        cancellationReason: effectiveCancelReason,
        cancelledAt: effectiveCancelledAt,
        requireApproval: scrim.requireApproval,
        scoringMode: scrim.scoringMode,
        scoringConfigSnapshot: scrim.scoringConfigSnapshot,
        featured: scrim.featured,
        bannerImage: scrim.bannerImage,
        createdAt: scrim.createdAt,
      },
      matches: matches.map((m) => {
        const pt = matchTableMap.get(m._id.toString());
        const publicStatus =
          m.resultStatus === "published" ? "published" : "scheduled";
        return {
          id: m._id.toString(),
          matchNumber: m.matchNumber,
          name: m.name,
          map: m.map,
          scheduledDate: m.scheduledDate,
          scheduledTime: m.scheduledTime,
          status: isAdmin ? m.status : publicStatus,
          resultStatus: isAdmin
            ? m.resultStatus
            : m.resultStatus === "published"
            ? "published"
            : "none",
          roomReleased: m.roomReleased,
          roomReleaseAt: m.roomReleaseAt,
          publishedAt: m.publishedAt,
          currentVersion: m.currentVersion,
          hasPublishedTable: Boolean(pt),
        };
      }),
      approvedTeams: registrations.map((r) => ({
        registrationId: r._id.toString(),
        teamId: r.teamId.toString(),
        teamName: r.rosterSnapshot.teamName,
        teamTag: r.rosterSnapshot.teamTag,
        teamCode: r.rosterSnapshot.teamCode,
        teamLogo: r.rosterSnapshot.teamLogo,
        captainIgn: r.rosterSnapshot.captain?.freeFireIgn,
        mainPlayers: r.rosterSnapshot.mainPlayers,
        substitutes: r.rosterSnapshot.substitutes,
      })),
      myRegistration,
      overallPointTable: overallTable
        ? {
            version: overallTable.version,
            publishedAt: overallTable.publishedAt,
            scoringMode: overallTable.scoringMode,
            standings: overallTable.standings,
          }
        : null,
      matchPointTables: matchTables.map((mt) => ({
        matchId: mt.matchId?.toString(),
        version: mt.version,
        publishedAt: mt.publishedAt,
        scoringMode: mt.scoringMode,
        standings: mt.standings,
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
    const admin = await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid scrim ID.", 400);

    const body = await parseSafeJson(request);
    const data = updateScrimSchema.parse(body);

    await connectDB();
    const scrim = await Scrim.findById(id);
    if (!scrim) return fail("Scrim not found.", 404);

    if (data.name !== undefined) scrim.name = data.name;
    if (data.description !== undefined) scrim.description = data.description;
    if (data.map !== undefined) scrim.map = data.map;
    if (data.date !== undefined) scrim.date = new Date(data.date);
    if (data.registrationDeadline !== undefined) {
      scrim.registrationDeadline = new Date(data.registrationDeadline);
    }
    if (data.matchStartTime !== undefined) scrim.matchStartTime = data.matchStartTime;
    if (data.minTeamSlots !== undefined) scrim.minTeamSlots = data.minTeamSlots;
    if (data.maxTeamSlots !== undefined) scrim.maxTeamSlots = data.maxTeamSlots;
    if (scrim.minTeamSlots > scrim.maxTeamSlots) {
      return fail("Minimum team slots cannot exceed maximum team slots.", 400);
    }
    if (data.entryFee !== undefined) scrim.entryFee = data.entryFee;
    if (data.prizePool !== undefined) scrim.prizePool = data.prizePool;
    if (data.rules !== undefined) scrim.rules = data.rules;
    if (data.status !== undefined) scrim.status = data.status;
    if (data.startMode !== undefined) scrim.startMode = data.startMode;
    if (data.requireApproval !== undefined) scrim.requireApproval = data.requireApproval;
    if (data.featured !== undefined) scrim.featured = data.featured;
    if (data.bannerImage !== undefined) scrim.bannerImage = data.bannerImage;

    // Allow updating scoring config snapshot ONLY before any results are published
    if (data.scoringConfig) {
      const hasPublished = await PointTable.exists({
        scrimId: scrim._id,
        status: "published",
      });
      if (hasPublished) {
        return fail(
          "Cannot alter scoring rules after match results have already been published.",
          400
        );
      }
      scrim.scoringMode = data.scoringMode || data.scoringConfig.mode;
      scrim.scoringConfigSnapshot = normalizeScoringConfig(data.scoringConfig);
    }

    // Add more match slots if numberOfMatches increased
    if (
      data.numberOfMatches !== undefined &&
      data.numberOfMatches > scrim.numberOfMatches
    ) {
      const extra = [];
      for (let i = scrim.numberOfMatches + 1; i <= data.numberOfMatches; i++) {
        extra.push({
          scrimId: scrim._id,
          matchNumber: i,
          name: `Match ${i}`,
          map: scrim.map,
          scheduledDate: scrim.date,
          scheduledTime: scrim.matchStartTime,
          status: "scheduled",
          resultStatus: "none",
          currentVersion: 0,
        });
      }
      await Match.insertMany(extra);
      scrim.numberOfMatches = data.numberOfMatches;
    }

    await scrim.save();
    await recordAudit({
      action: "scrim_updated",
      entityType: "scrim",
      entityId: scrim._id.toString(),
      scrimId: scrim._id,
      actor: admin,
      newData: { status: scrim.status, name: scrim.name },
      ipAddress: getClientIp(request),
    });

    return ok({
      scrim: {
        id: scrim._id.toString(),
        status: scrim.status,
        name: scrim.name,
        numberOfMatches: scrim.numberOfMatches,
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
    const admin = await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid scrim ID.", 400);

    await connectDB();
    const scrim = await Scrim.findById(id);
    if (!scrim) return fail("Scrim not found.", 404);

    if (scrim.status !== "draft" && scrim.status !== "cancelled") {
      return fail(
        "Only draft or cancelled scrims can be deleted. Cancel the scrim first.",
        400
      );
    }

    await Promise.all([
      Match.deleteMany({ scrimId: scrim._id }),
      ScrimRegistration.deleteMany({ scrimId: scrim._id }),
      Scrim.deleteOne({ _id: scrim._id }),
    ]);

    await recordAudit({
      action: "scrim_deleted",
      entityType: "scrim",
      entityId: id,
      actor: admin,
      previousData: { name: scrim.name, scrimCode: scrim.scrimCode },
      ipAddress: getClientIp(request),
    });

    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

