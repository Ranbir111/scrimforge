import { requireAuth } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { MatchResult } from "@/models/MatchResult";
import { Team } from "@/models/Team";

export async function GET() {
  try {
    const user = await requireAuth();
    await connectDB();

    if (!user.activeTeamId) {
      return ok({ team: null, results: [], chartData: [] });
    }

    const [team, results] = await Promise.all([
      Team.findById(user.activeTeamId).select("name tag logo stats").lean(),
      MatchResult.find({
        teamId: user.activeTeamId,
        status: "published",
      })
        .populate("scrimId", "name scrimCode map scoringMode")
        .populate("matchId", "matchNumber name publishedAt")
        .sort({ createdAt: 1 })
        .limit(30)
        .lean(),
    ]);

    return ok({
      team: team
        ? {
            id: team._id.toString(),
            name: team.name,
            tag: team.tag,
            logo: team.logo,
            stats: team.stats,
          }
        : null,
      results: [...results].reverse().map((r) => ({
        id: r._id.toString(),
        scrimName:
          (r.scrimId as unknown as { name?: string })?.name || "Unknown Scrim",
        map: (r.scrimId as unknown as { map?: string })?.map || "—",
        scoringMode:
          (r.scrimId as unknown as { scoringMode?: string })?.scoringMode ||
          "standard",
        matchName:
          (r.matchId as unknown as { name?: string })?.name || "Match",
        publishedAt: (r.matchId as unknown as { publishedAt?: Date })
          ?.publishedAt,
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
      chartData: results.map((r, i) => ({
        label: `M${i + 1}`,
        points: r.totalPoints,
        kills: r.kills,
        placementPts: r.placementPoints,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

