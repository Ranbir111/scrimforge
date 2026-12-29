import { NextRequest } from "next/server";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB, withTransaction } from "@/lib/db";
import { normalizeScoringConfig } from "@/lib/scoring";
import { escapeRegex, getClientIp } from "@/lib/security";
import { generateCode } from "@/lib/utils";
import { createScrimSchema } from "@/lib/validation";
import { Match } from "@/models/Match";
import { Scrim } from "@/models/Scrim";
import { ScrimRegistration } from "@/models/ScrimRegistration";
import { recordAudit } from "@/services/audit";
import { getGlobalDefaultScoringConfig } from "@/services/scoring";
import { syncAllPendingScrimLifecycles } from "@/services/scrim-lifecycle";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    await syncAllPendingScrimLifecycles();
    const user = await getCurrentUser();
    const isAdmin = user?.role === "admin";

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status") || "all";
    const map = searchParams.get("map") || "all";
    const scoringMode = searchParams.get("scoringMode") || "all";
    const featured = searchParams.get("featured");
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 12)));

    const filter: Record<string, unknown> = {};
    if (!isAdmin) {
      filter.status = { $ne: "draft" };
    }
    if (status !== "all") {
      filter.status = isAdmin
        ? status
        : status === "draft"
        ? "__none__"
        : status;
    }
    if (map !== "all") filter.map = map;
    if (scoringMode !== "all") filter.scoringMode = scoringMode;
    if (featured === "true") filter.featured = true;
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: rx }, { scrimCode: rx }, { map: rx }];
    }

    const [scrims, total] = await Promise.all([
      Scrim.find(filter)
        .sort({ date: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Scrim.countDocuments(filter),
    ]);

    const scrimIds = scrims.map((s) => s._id);
    const regCounts = await ScrimRegistration.aggregate([
      {
        $match: {
          scrimId: { $in: scrimIds },
          status: { $in: ["approved", "pending"] },
        },
      },
      {
        $group: {
          _id: { scrimId: "$scrimId", status: "$status" },
          count: { $sum: 1 },
        },
      },
    ]);

    const countMap = new Map<string, { approved: number; pending: number }>();
    for (const row of regCounts) {
      const sid = row._id.scrimId.toString();
      const entry = countMap.get(sid) || { approved: 0, pending: 0 };
      if (row._id.status === "approved") entry.approved = row.count;
      if (row._id.status === "pending") entry.pending = row.count;
      countMap.set(sid, entry);
    }

    return ok({
      scrims: scrims.map((s) => {
        const counts = countMap.get(s._id.toString()) || {
          approved: 0,
          pending: 0,
        };
        return {
          id: s._id.toString(),
          scrimCode: s.scrimCode,
          name: s.name,
          description: s.description,
          game: s.game,
          mode: s.mode,
          map: s.map,
          date: s.date,
          registrationDeadline: s.registrationDeadline,
          matchStartTime: s.matchStartTime,
          numberOfMatches: s.numberOfMatches,
          minTeamSlots: s.minTeamSlots || 2,
          maxTeamSlots: s.maxTeamSlots,
          approvedCount: counts.approved,
          pendingCount: counts.pending,
          availableSlots: Math.max(0, s.maxTeamSlots - counts.approved),
          entryFee: s.entryFee,
          prizePool: s.prizePool,
          status: s.status,
          startMode: s.startMode || "auto",
          cancellationReason: s.cancellationReason || "",
          requireApproval: s.requireApproval,
          scoringMode: s.scoringMode,
          scoringName: s.scoringConfigSnapshot?.name || "Standard Scoring",
          featured: s.featured,
          bannerImage: s.bannerImage,
          createdAt: s.createdAt,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireRole(["admin"]);
    const body = await parseSafeJson(request);
    const data = createScrimSchema.parse(body);

    const scrimDate = new Date(data.date);
    const regDeadline = new Date(data.registrationDeadline);
    if (Number.isNaN(scrimDate.getTime()) || Number.isNaN(regDeadline.getTime())) {
      return fail("Invalid scrim date or registration deadline.", 400);
    }

    const created = await withTransaction(async (session) => {
      let scoringSnapshot;
      if (data.scoringMode === "custom" && data.scoringConfig) {
        scoringSnapshot = normalizeScoringConfig({
          ...data.scoringConfig,
          mode: "custom",
        });
      } else {
        scoringSnapshot = await getGlobalDefaultScoringConfig(session);
        scoringSnapshot.mode = "standard";
      }

      let scrimCode = generateCode("SC", 6);
      for (let i = 0; i < 5; i++) {
        const exists = await Scrim.exists({ scrimCode }).session(session ?? null);
        if (!exists) break;
        scrimCode = generateCode("SC", 6);
      }

      const [scrim] = await Scrim.create(
        [
          {
            scrimCode,
            name: data.name,
            description: data.description,
            game: "Free Fire",
            mode: "Battle Royale",
            map: data.map,
            date: scrimDate,
            registrationDeadline: regDeadline,
            matchStartTime: data.matchStartTime,
            numberOfMatches: data.numberOfMatches,
            minTeamSlots: data.minTeamSlots,
            maxTeamSlots: data.maxTeamSlots,
            entryFee: data.entryFee,
            prizePool: data.prizePool,
            rules: data.rules,
            status: data.status,
            startMode: data.startMode,
            requireApproval: data.requireApproval,
            scoringMode: data.scoringMode,
            scoringConfigSnapshot: scoringSnapshot,
            featured: data.featured,
            bannerImage: data.bannerImage || "",
            createdBy: admin._id,
          },
        ],
        session ? { session } : undefined
      );

      // Automatically provision matches 1..N for this scrim
      const matchDocs = Array.from({ length: data.numberOfMatches }, (_, idx) => ({
        scrimId: scrim._id,
        matchNumber: idx + 1,
        name: `Match ${idx + 1}`,
        map: data.map,
        scheduledDate: scrimDate,
        scheduledTime: data.matchStartTime,
        status: "scheduled",
        resultStatus: "none",
        currentVersion: 0,
      }));
      await Match.insertMany(matchDocs, session ? { session } : {});

      await recordAudit(
        {
          action: "scrim_created",
          entityType: "scrim",
          entityId: scrim._id.toString(),
          scrimId: scrim._id,
          actor: admin,
          newData: {
            scrimCode: scrim.scrimCode,
            name: scrim.name,
            scoringMode: scrim.scoringMode,
            maxTeamSlots: scrim.maxTeamSlots,
            numberOfMatches: scrim.numberOfMatches,
          },
          ipAddress: getClientIp(request),
        },
        session
      );

      return scrim;
    });

    return ok(
      {
        scrim: {
          id: created._id.toString(),
          scrimCode: created.scrimCode,
          name: created.name,
          status: created.status,
          scoringMode: created.scoringMode,
          scoringConfigSnapshot: created.scoringConfigSnapshot,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}

