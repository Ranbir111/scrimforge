import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { withTransaction } from "@/lib/db";
import { connectDB } from "@/lib/db";
import {
  aggregateOverallStandings,
  buildMatchStandings,
  calculateMatchResultPoints,
  normalizeScoringConfig,
  validateMatchResults,
  type TeamSummaryMeta,
} from "@/lib/scoring";
import { getClientIp, isValidObjectId } from "@/lib/security";
import { saveMatchResultsSchema } from "@/lib/validation";
import { Match } from "@/models/Match";
import { MatchResult } from "@/models/MatchResult";
import { PointTable } from "@/models/PointTable";
import { Scrim } from "@/models/Scrim";
import { ScrimRegistration } from "@/models/ScrimRegistration";
import { recordAudit } from "@/services/audit";
import { notifyTeamMembers } from "@/services/notifications";
import { recomputeTeamCareerStats } from "@/services/scoring";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // Only administrators can inspect drafts and raw match result sheets
    await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid match ID.", 400);

    await connectDB();
    const match = await Match.findById(id).lean();
    if (!match) return fail("Match not found.", 404);

    const [scrim, approvedRegs, draftResults, publishedResults, versions] =
      await Promise.all([
        Scrim.findById(match.scrimId).lean(),
        ScrimRegistration.find({
          scrimId: match.scrimId,
          status: "approved",
        })
          .sort({ reviewedAt: 1, createdAt: 1 })
          .lean(),
        MatchResult.find({ matchId: match._id, status: "draft" }).lean(),
        MatchResult.find({ matchId: match._id, status: "published" }).lean(),
        PointTable.find({
          scrimId: match.scrimId,
          scope: "match",
          matchId: match._id,
        })
          .sort({ version: -1 })
          .select("version status isCurrent publishedAt correctionReason standings")
          .lean(),
      ]);

    if (!scrim) return fail("Scrim not found.", 404);

    const activeSource =
      draftResults.length > 0 ? draftResults : publishedResults;

    return ok({
      match: {
        id: match._id.toString(),
        scrimId: match.scrimId.toString(),
        matchNumber: match.matchNumber,
        name: match.name,
        map: match.map,
        status: match.status,
        resultStatus: match.resultStatus,
        currentVersion: match.currentVersion,
        publishedAt: match.publishedAt,
        lastEditedAt: match.lastEditedAt,
      },
      scrim: {
        id: scrim._id.toString(),
        name: scrim.name,
        scrimCode: scrim.scrimCode,
        scoringMode: scrim.scoringMode,
        scoringConfigSnapshot: scrim.scoringConfigSnapshot,
      },
      approvedTeams: approvedRegs.map((r) => ({
        teamId: r.teamId.toString(),
        registrationId: r._id.toString(),
        teamName: r.rosterSnapshot.teamName,
        teamTag: r.rosterSnapshot.teamTag,
        teamCode: r.rosterSnapshot.teamCode,
        teamLogo: r.rosterSnapshot.teamLogo,
      })),
      hasDraft: draftResults.length > 0,
      hasPublished: publishedResults.length > 0,
      results: activeSource.map((r) => ({
        teamId: r.teamId.toString(),
        status: r.status,
        participationStatus: r.participationStatus,
        placement: r.placement,
        kills: r.kills,
        placementPoints: r.placementPoints,
        killPoints: r.killPoints,
        booyahBonus: r.booyahBonus,
        survivalBonus: r.survivalBonus,
        mvpBonus: r.mvpBonus,
        bonusPoints: r.bonusPoints,
        deductionPoints: r.deductionPoints,
        totalPoints: r.totalPoints,
        isBooyah: r.isBooyah,
        applySurvivalBonus: r.applySurvivalBonus,
        applyMvpBonus: r.applyMvpBonus,
        mvpIgn: r.mvpIgn,
        customAdjustmentNote: r.customAdjustmentNote,
      })),
      versions: versions.map((v) => ({
        version: v.version,
        status: v.status,
        isCurrent: v.isCurrent,
        publishedAt: v.publishedAt,
        correctionReason: v.correctionReason,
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
    const admin = await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid match ID.", 400);

    const body = await parseSafeJson(request);
    const data = saveMatchResultsSchema.parse(body);
    const ip = getClientIp(request);

    const responseData = await withTransaction(async (session) => {
      const matchQuery = Match.findById(id);
      if (session) matchQuery.session(session);
      const match = await matchQuery;
      if (!match) {
        throw Object.assign(new Error("Match not found."), { status: 404 });
      }

      const scrimQuery = Scrim.findById(match.scrimId);
      if (session) scrimQuery.session(session);
      const scrim = await scrimQuery;
      if (!scrim) {
        throw Object.assign(new Error("Scrim not found."), { status: 404 });
      }

      const regsQuery = ScrimRegistration.find({
        scrimId: scrim._id,
        status: "approved",
      });
      if (session) regsQuery.session(session);
      const approvedRegs = await regsQuery.lean();

      const approvedTeamIds = approvedRegs.map((r) => r.teamId.toString());
      const regByTeamId = new Map(
        approvedRegs.map((r) => [r.teamId.toString(), r])
      );

      if (approvedTeamIds.length === 0) {
        throw Object.assign(
          new Error("No approved teams found for this scrim yet."),
          { status: 400 }
        );
      }

      const isPublish = data.action === "publish";
      const validation = validateMatchResults(data.results, approvedTeamIds, {
        requireAllTeams: isPublish,
      });

      if (!validation.valid) {
        throw Object.assign(
          new Error(validation.errors[0]?.message || "Invalid match results."),
          { status: 400, details: validation.errors }
        );
      }

      const isCorrection = isPublish && match.resultStatus === "published";
      if (isCorrection && (!data.correctionReason || data.correctionReason.trim().length < 5)) {
        throw Object.assign(
          new Error(
            "A correction reason (at least 5 characters) is required when editing already published results."
          ),
          { status: 400 }
        );
      }

      // Compute ALL points authoritatively on the server from the scrim snapshot
      const scoringConfig = normalizeScoringConfig(scrim.scoringConfigSnapshot);
      const computedResults = data.results.map((entry) => ({
        raw: entry,
        computed: calculateMatchResultPoints(entry, scoringConfig),
      }));

      const teamMetaMap = new Map<string, TeamSummaryMeta>();
      for (const r of approvedRegs) {
        teamMetaMap.set(r.teamId.toString(), {
          teamId: r.teamId.toString(),
          teamName: r.rosterSnapshot.teamName,
          teamTag: r.rosterSnapshot.teamTag,
          teamLogo: r.rosterSnapshot.teamLogo || "",
          teamCode: r.rosterSnapshot.teamCode,
        });
      }

      const matchStandings = buildMatchStandings(
        computedResults.map((c) => c.computed),
        teamMetaMap,
        scoringConfig.tieBreakers
      );

      if (!isPublish) {
        // Save DRAFT without affecting any public standings or published results
        await MatchResult.deleteMany(
          { matchId: match._id, status: "draft" },
          session ? { session } : undefined
        );

        const draftDocs = computedResults.map(({ raw, computed }) => ({
          scrimId: scrim._id,
          matchId: match._id,
          teamId: raw.teamId,
          registrationId: regByTeamId.get(raw.teamId)?._id ?? null,
          status: "draft" as const,
          participationStatus: computed.participationStatus,
          placement: computed.placement,
          kills: computed.kills,
          placementPoints: computed.placementPoints,
          killPoints: computed.killPoints,
          booyahBonus: computed.booyahBonus,
          survivalBonus: computed.survivalBonus,
          mvpBonus: computed.mvpBonus,
          bonusPoints: computed.bonusPoints,
          deductionPoints: computed.deductionPoints,
          totalPoints: computed.totalPoints,
          isBooyah: computed.isBooyah,
          mvpIgn: computed.mvpIgn,
          applySurvivalBonus: Boolean(raw.applySurvivalBonus),
          applyMvpBonus: Boolean(raw.applyMvpBonus),
          customAdjustmentNote: computed.customAdjustmentNote,
          version: (match.currentVersion || 0) + 1,
          enteredBy: admin._id,
          updatedBy: admin._id,
        }));

        await MatchResult.insertMany(draftDocs, session ? { session } : {});

        if (match.resultStatus !== "published") {
          match.resultStatus = "draft";
          match.status = "draft_results";
        }
        match.lastEditedAt = new Date();
        match.lastEditedBy = admin._id;
        await match.save(session ? { session } : undefined);

        await recordAudit(
          {
            action: "match_results_draft_saved",
            entityType: "match_result",
            entityId: match._id.toString(),
            scrimId: scrim._id,
            matchId: match._id,
            actor: admin,
            newData: { count: draftDocs.length, topTeam: matchStandings[0]?.teamName },
            ipAddress: ip,
          },
          session
        );

        return {
          status: "draft",
          version: match.currentVersion,
          standings: matchStandings,
        };
      }

      // === PUBLISH (or CORRECT PUBLISHED) FLOW ===
      const prevPublishedQuery = MatchResult.find({
        matchId: match._id,
        status: "published",
      });
      if (session) prevPublishedQuery.session(session);
      const previousPublished = await prevPublishedQuery.lean();

      const nextVersion = (match.currentVersion || 0) + 1;

      await MatchResult.deleteMany(
        { matchId: match._id, status: { $in: ["published", "draft"] } },
        session ? { session } : undefined
      );

      const publishedDocs = computedResults.map(({ raw, computed }) => ({
        scrimId: scrim._id,
        matchId: match._id,
        teamId: raw.teamId,
        registrationId: regByTeamId.get(raw.teamId)?._id ?? null,
        status: "published" as const,
        participationStatus: computed.participationStatus,
        placement: computed.placement,
        kills: computed.kills,
        placementPoints: computed.placementPoints,
        killPoints: computed.killPoints,
        booyahBonus: computed.booyahBonus,
        survivalBonus: computed.survivalBonus,
        mvpBonus: computed.mvpBonus,
        bonusPoints: computed.bonusPoints,
        deductionPoints: computed.deductionPoints,
        totalPoints: computed.totalPoints,
        isBooyah: computed.isBooyah,
        mvpIgn: computed.mvpIgn,
        applySurvivalBonus: Boolean(raw.applySurvivalBonus),
        applyMvpBonus: Boolean(raw.applyMvpBonus),
        customAdjustmentNote: computed.customAdjustmentNote,
        version: nextVersion,
        enteredBy: admin._id,
        updatedBy: admin._id,
      }));

      await MatchResult.insertMany(
        publishedDocs,
        session ? { session } : {}
      );

      // Supersede previous match point table version
      await PointTable.updateMany(
        { scrimId: scrim._id, scope: "match", matchId: match._id, isCurrent: true },
        { $set: { isCurrent: false, status: "superseded" } },
        session ? { session } : undefined
      );

      await PointTable.create(
        [
          {
            scrimId: scrim._id,
            scope: "match",
            matchId: match._id,
            version: nextVersion,
            status: "published",
            isCurrent: true,
            scoringMode: scoringConfig.mode,
            scoringSnapshot: scoringConfig,
            standings: matchStandings,
            publishedAt: new Date(),
            publishedBy: admin._id,
            correctionReason: data.correctionReason || "",
          },
        ],
        session ? { session } : undefined
      );

      // Recompute OVERALL tournament leaderboard across all published matches of this scrim
      const allPublishedQuery = MatchResult.find({
        scrimId: scrim._id,
        status: "published",
      });
      if (session) allPublishedQuery.session(session);
      const allPublishedResults = await allPublishedQuery.lean();

      const overallStandings = aggregateOverallStandings(
        allPublishedResults.map((r) => ({
          teamId: r.teamId.toString(),
          participationStatus: r.participationStatus,
          placement: r.placement,
          kills: r.kills,
          placementPoints: r.placementPoints,
          killPoints: r.killPoints,
          bonusPoints: r.bonusPoints,
          deductionPoints: r.deductionPoints,
          totalPoints: r.totalPoints,
          isBooyah: r.isBooyah,
        })),
        teamMetaMap,
        scoringConfig.tieBreakers
      );

      const latestOverallQuery = PointTable.findOne({
        scrimId: scrim._id,
        scope: "overall",
      }).sort({ version: -1 });
      if (session) latestOverallQuery.session(session);
      const latestOverall = await latestOverallQuery.lean();
      const nextOverallVersion = (latestOverall?.version || 0) + 1;

      await PointTable.updateMany(
        { scrimId: scrim._id, scope: "overall", isCurrent: true },
        { $set: { isCurrent: false, status: "superseded" } },
        session ? { session } : undefined
      );

      await PointTable.create(
        [
          {
            scrimId: scrim._id,
            scope: "overall",
            matchId: null,
            version: nextOverallVersion,
            status: "published",
            isCurrent: true,
            scoringMode: scoringConfig.mode,
            scoringSnapshot: scoringConfig,
            standings: overallStandings,
            publishedAt: new Date(),
            publishedBy: admin._id,
            correctionReason: data.correctionReason || "",
          },
        ],
        session ? { session } : undefined
      );

      match.resultStatus = "published";
      match.status = "published";
      match.currentVersion = nextVersion;
      match.publishedAt = match.publishedAt || new Date();
      match.publishedBy = admin._id;
      match.lastEditedAt = new Date();
      match.lastEditedBy = admin._id;
      await match.save(session ? { session } : undefined);

      // Update scrim career stats for all participating teams
      await recomputeTeamCareerStats(approvedTeamIds, session);

      // Audit log with previous and new snapshots
      await recordAudit(
        {
          action: isCorrection
            ? "published_results_corrected"
            : "match_results_published",
          entityType: "point_table",
          entityId: match._id.toString(),
          scrimId: scrim._id,
          matchId: match._id,
          actor: admin,
          reason: data.correctionReason || "Initial publication",
          version: nextVersion,
          previousData: isCorrection
            ? previousPublished.map((p) => ({
                teamId: p.teamId.toString(),
                placement: p.placement,
                kills: p.kills,
                totalPoints: p.totalPoints,
              }))
            : null,
          newData: matchStandings.map((s) => ({
            rank: s.rank,
            teamId: s.teamId,
            teamName: s.teamName,
            kills: s.kills,
            totalPoints: s.totalPoints,
          })),
          ipAddress: ip,
        },
        session
      );

      await notifyTeamMembers(
        approvedRegs.map((r) => r.teamId),
        {
          type: isCorrection ? "results_updated" : "results_published",
          title: isCorrection
            ? `Results Updated: ${scrim.name} (${match.name})`
            : `Results Published: ${scrim.name} (${match.name})`,
          message: isCorrection
            ? `Official results for ${match.name} were updated (v${nextVersion}). Reason: ${data.correctionReason}`
            : `Official point table for ${match.name} and updated overall standings are now live!`,
          link: `/point-tables?scrimId=${scrim._id}`,
        },
        session
      );

      return {
        status: "published",
        version: nextVersion,
        overallVersion: nextOverallVersion,
        standings: matchStandings,
        overallStandings,
      };
    });

    return ok(responseData);
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof (error as { status: unknown }).status === "number"
    ) {
      return fail(
        error instanceof Error ? error.message : "Failed",
        (error as { status: number }).status,
        (error as { details?: unknown }).details
      );
    }
    return handleApiError(error);
  }
}

