import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { escapeRegex } from "@/lib/security";
import { Team } from "@/models/Team";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 50)));

    const filter: Record<string, unknown> = { status: "active" };
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: rx }, { tag: rx }, { teamCode: rx }];
    }

    const teams = await Team.find(filter)
      .sort({
        "stats.totalPoints": -1,
        "stats.scrimsWon": -1,
        "stats.booyahs": -1,
        "stats.totalKills": -1,
        createdAt: 1,
      })
      .limit(limit)
      .select("teamCode name tag logo stats mainPlayers")
      .lean();

    return ok({
      rankings: teams.map((t, idx) => ({
        rank: idx + 1,
        id: t._id.toString(),
        teamCode: t.teamCode,
        name: t.name,
        tag: t.tag,
        logo: t.logo || "",
        matchesPlayed: t.stats?.matchesPlayed || 0,
        scrimsPlayed: t.stats?.scrimsPlayed || 0,
        scrimsWon: t.stats?.scrimsWon || 0,
        booyahs: t.stats?.booyahs || 0,
        totalKills: t.stats?.totalKills || 0,
        totalPoints: t.stats?.totalPoints || 0,
        rosterCount: t.mainPlayers?.length || 0,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

