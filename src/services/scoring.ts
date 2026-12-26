import type mongoose from "mongoose";
import { DEFAULT_SCORING_CONFIG } from "@/lib/constants";
import {
  normalizeScoringConfig,
  type ScoringConfigSnapshot,
} from "@/lib/scoring";
import { ScoringConfiguration } from "@/models/ScoringConfiguration";

export async function getGlobalDefaultScoringConfig(
  session?: mongoose.ClientSession | null
): Promise<ScoringConfigSnapshot> {
  const query = ScoringConfiguration.findOne({
    mode: "standard",
    isGlobalDefault: true,
  });
  if (session) query.session(session);
  const doc = await query.lean();

  if (!doc) {
    return normalizeScoringConfig(DEFAULT_SCORING_CONFIG);
  }

  return normalizeScoringConfig({
    name: doc.name,
    mode: "standard",
    placementPoints: doc.placementPoints,
    killPointValue: doc.killPointValue,
    booyahBonus: doc.booyahBonus,
    survivalBonus: doc.survivalBonus,
    mvpBonus: doc.mvpBonus,
    customBonuses: doc.customBonuses,
    tieBreakers: doc.tieBreakers,
    rankedPositionsCount: doc.rankedPositionsCount,
    unrankedPoints: doc.unrankedPoints,
  });
}

export async function recomputeTeamCareerStats(
  teamIds: string[],
  session?: mongoose.ClientSession | null
) {
  if (teamIds.length === 0) return;
  const { MatchResult } = await import("@/models/MatchResult");
  const { PointTable } = await import("@/models/PointTable");
  const { Team } = await import("@/models/Team");
  const mongooseMod = (await import("mongoose")).default;

  for (const tid of Array.from(new Set(teamIds))) {
    if (!mongooseMod.Types.ObjectId.isValid(tid)) continue;
    const teamObjId = new mongooseMod.Types.ObjectId(tid);

    const aggQuery = MatchResult.aggregate([
      { $match: { teamId: teamObjId, status: "published" } },
      {
        $group: {
          _id: "$teamId",
          matchesPlayed: {
            $sum: { $cond: [{ $eq: ["$participationStatus", "played"] }, 1, 0] },
          },
          booyahs: { $sum: { $cond: ["$isBooyah", 1, 0] } },
          totalKills: { $sum: "$kills" },
          totalPoints: { $sum: "$totalPoints" },
          scrimsSet: { $addToSet: "$scrimId" },
        },
      },
    ]);
    if (session) aggQuery.session(session);
    const agg = await aggQuery;

    // Count scrims won (rank 1 in current overall published PointTable)
    const winQuery = PointTable.countDocuments({
      scope: "overall",
      isCurrent: true,
      status: "published",
      standings: { $elemMatch: { teamId: tid, rank: 1 } },
    });
    if (session) winQuery.session(session);
    const scrimsWon = await winQuery;

    const stats = agg[0]
      ? {
          matchesPlayed: agg[0].matchesPlayed || 0,
          scrimsPlayed: (agg[0].scrimsSet || []).length,
          scrimsWon,
          booyahs: agg[0].booyahs || 0,
          totalKills: agg[0].totalKills || 0,
          totalPoints: Math.round((agg[0].totalPoints || 0) * 100) / 100,
        }
      : {
          matchesPlayed: 0,
          scrimsPlayed: 0,
          scrimsWon,
          booyahs: 0,
          totalKills: 0,
          totalPoints: 0,
        };

    await Team.updateOne(
      { _id: teamObjId },
      { $set: { stats } },
      session ? { session } : undefined
    );
  }
}

