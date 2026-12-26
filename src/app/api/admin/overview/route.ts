import { requireRole } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { AuditLog } from "@/models/AuditLog";
import { Match } from "@/models/Match";
import { Scrim } from "@/models/Scrim";
import { ScrimRegistration } from "@/models/ScrimRegistration";
import { Team } from "@/models/Team";
import { User } from "@/models/User";

export async function GET() {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const [
      totalPlayers,
      totalTeams,
      eligibleTeams,
      totalScrims,
      openScrims,
      pendingRegistrations,
      approvedRegistrations,
      publishedMatches,
      draftMatches,
      scrimsByStatus,
      registrationsTrend,
      recentLogs,
      topTeams,
    ] = await Promise.all([
      User.countDocuments({ role: { $in: ["player", "captain"] } }),
      Team.countDocuments({ status: "active" }),
      Team.countDocuments({ status: "active", mainPlayers: { $size: 4 } }),
      Scrim.countDocuments(),
      Scrim.countDocuments({ status: "registration_open" }),
      ScrimRegistration.countDocuments({ status: "pending" }),
      ScrimRegistration.countDocuments({ status: "approved" }),
      Match.countDocuments({ resultStatus: "published" }),
      Match.countDocuments({ resultStatus: "draft" }),
      Scrim.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      ScrimRegistration.aggregate([
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 14 },
      ]),
      AuditLog.find().sort({ createdAt: -1 }).limit(10).lean(),
      Team.find({ status: "active" })
        .sort({ "stats.totalPoints": -1 })
        .limit(6)
        .select("name tag stats")
        .lean(),
    ]);

    return ok({
      kpis: {
        totalPlayers,
        totalTeams,
        eligibleTeams,
        totalScrims,
        openScrims,
        pendingRegistrations,
        approvedRegistrations,
        publishedMatches,
        draftMatches,
      },
      charts: {
        scrimsByStatus: scrimsByStatus.map((s) => ({
          status: s._id,
          count: s.count,
        })),
        registrationsTrend: registrationsTrend.map((r) => ({
          date: r._id,
          registrations: r.count,
        })),
        topTeams: topTeams.map((t) => ({
          name: t.tag,
          fullName: t.name,
          points: t.stats?.totalPoints || 0,
          kills: t.stats?.totalKills || 0,
          booyahs: t.stats?.booyahs || 0,
        })),
      },
      recentLogs: recentLogs.map((l) => ({
        id: l._id.toString(),
        action: l.action,
        entityType: l.entityType,
        actorName: l.actorName,
        reason: l.reason,
        createdAt: l.createdAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

