import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Match } from "@/models/Match";
import { Scrim } from "@/models/Scrim";
import { Team } from "@/models/Team";
import { User } from "@/models/User";

export async function GET() {
  try {
    await connectDB();
    const [players, teams, scrims, matchesPublished] = await Promise.all([
      User.countDocuments({ role: { $in: ["player", "captain"] }, isActive: true }),
      Team.countDocuments({ status: "active" }),
      Scrim.countDocuments({ status: { $ne: "draft" } }),
      Match.countDocuments({ resultStatus: "published" }),
    ]);

    return ok({
      players,
      teams,
      scrims,
      matchesPublished,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

