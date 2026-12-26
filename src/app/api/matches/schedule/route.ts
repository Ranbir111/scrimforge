import { requireAuth } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Match } from "@/models/Match";
import { ScrimRegistration } from "@/models/ScrimRegistration";

export async function GET() {
  try {
    const user = await requireAuth();
    await connectDB();

    const regs = await ScrimRegistration.find({
      status: "approved",
      $or: [
        ...(user.activeTeamId ? [{ teamId: user.activeTeamId }] : []),
        { "rosterSnapshot.mainPlayers.userId": user._id },
        { "rosterSnapshot.substitutes.userId": user._id },
      ],
    })
      .select("scrimId teamId rosterSnapshot")
      .lean();

    if (regs.length === 0) {
      return ok({ schedule: [] });
    }

    const scrimIds = regs.map((r) => r.scrimId);
    const matches = await Match.find({
      scrimId: { $in: scrimIds },
      status: { $ne: "cancelled" },
    })
      .select("-roomId -roomPassword -roomInstructions")
      .populate("scrimId", "name scrimCode map status scoringMode")
      .sort({ scheduledDate: 1, matchNumber: 1 })
      .lean();

    const now = new Date();
    return ok({
      schedule: matches.map((m) => {
        const s = m.scrimId as unknown as {
          _id: { toString(): string };
          name: string;
          scrimCode: string;
          map: string;
          status: string;
          scoringMode: string;
        } | null;
        const canAccessRoom =
          m.roomReleased ||
          Boolean(m.roomReleaseAt && new Date(m.roomReleaseAt) <= now);

        return {
          matchId: m._id.toString(),
          matchNumber: m.matchNumber,
          name: m.name,
          map: m.map,
          scheduledDate: m.scheduledDate,
          scheduledTime: m.scheduledTime,
          status: m.resultStatus === "published" ? "published" : m.status === "draft_results" ? "scheduled" : m.status,
          roomReleased: m.roomReleased,
          roomReleaseAt: m.roomReleaseAt,
          canAccessRoom,
          scrim: s
            ? {
                id: s._id.toString(),
                name: s.name,
                scrimCode: s.scrimCode,
                map: s.map,
                status: s.status,
                scoringMode: s.scoringMode,
              }
            : null,
        };
      }),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

