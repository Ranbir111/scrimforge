import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/security";
import { Match } from "@/models/Match";
import { PointTable } from "@/models/PointTable";
import { Scrim } from "@/models/Scrim";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const scrimId = searchParams.get("scrimId");
    const matchId = searchParams.get("matchId");

    // Return list of scrims that are publicly visible (non-draft) for dropdown filter
    const scrims = await Scrim.find({ status: { $ne: "draft" } })
      .sort({ date: -1 })
      .select("name scrimCode map date status scoringMode scoringConfigSnapshot")
      .limit(50)
      .lean();

    const selectedScrim = scrimId && isValidObjectId(scrimId)
      ? scrims.find((s) => s._id.toString() === scrimId) ?? null
      : scrims[0] ?? null;

    if (!selectedScrim) {
      return ok({
        scrims: [],
        selectedScrim: null,
        matches: [],
        overall: null,
        matchTable: null,
        resultsAwaited: true,
      });
    }

    const [matches, overallTable, matchTables] = await Promise.all([
      Match.find({ scrimId: selectedScrim._id })
        .select("matchNumber name map resultStatus publishedAt currentVersion")
        .sort({ matchNumber: 1 })
        .lean(),
      PointTable.findOne({
        scrimId: selectedScrim._id,
        scope: "overall",
        isCurrent: true,
        status: "published",
      }).lean(),
      PointTable.find({
        scrimId: selectedScrim._id,
        scope: "match",
        isCurrent: true,
        status: "published",
      }).lean(),
    ]);

    const selectedMatchTable =
      matchId && isValidObjectId(matchId)
        ? matchTables.find((mt) => mt.matchId?.toString() === matchId) ?? null
        : null;

    return ok({
      scrims: scrims.map((s) => ({
        id: s._id.toString(),
        name: s.name,
        scrimCode: s.scrimCode,
        map: s.map,
        date: s.date,
        status: s.status,
        scoringMode: s.scoringMode,
      })),
      selectedScrim: {
        id: selectedScrim._id.toString(),
        name: selectedScrim.name,
        scrimCode: selectedScrim.scrimCode,
        map: selectedScrim.map,
        date: selectedScrim.date,
        status: selectedScrim.status,
        scoringMode: selectedScrim.scoringMode,
        scoringConfig: selectedScrim.scoringConfigSnapshot,
      },
      matches: matches.map((m) => ({
        id: m._id.toString(),
        matchNumber: m.matchNumber,
        name: m.name,
        map: m.map,
        published: m.resultStatus === "published",
        publishedAt: m.resultStatus === "published" ? m.publishedAt : null,
        version: m.resultStatus === "published" ? m.currentVersion : 0,
      })),
      overall: overallTable
        ? {
            version: overallTable.version,
            publishedAt: overallTable.publishedAt,
            scoringMode: overallTable.scoringMode,
            standings: overallTable.standings,
            correctionReason: overallTable.correctionReason,
          }
        : null,
      matchTable: selectedMatchTable
        ? {
            matchId: selectedMatchTable.matchId?.toString(),
            version: selectedMatchTable.version,
            publishedAt: selectedMatchTable.publishedAt,
            scoringMode: selectedMatchTable.scoringMode,
            standings: selectedMatchTable.standings,
            correctionReason: selectedMatchTable.correctionReason,
          }
        : null,
      resultsAwaited: !overallTable,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

