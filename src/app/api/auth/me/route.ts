import { getCurrentUser, requireAuth, serializeUser } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { updateProfileSchema } from "@/lib/validation";
import { Team } from "@/models/Team";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return ok({ user: null, team: null });
    }

    let team = null;
    if (user.activeTeamId) {
      await connectDB();
      team = await Team.findOne({ _id: user.activeTeamId, status: "active" })
        .select("teamCode name tag logo captainId mainPlayers substitutes stats")
        .lean();
    }

    return ok({
      user: serializeUser(user),
      team: team
        ? {
            id: team._id.toString(),
            teamCode: team.teamCode,
            name: team.name,
            tag: team.tag,
            logo: team.logo,
            captainId: team.captainId.toString(),
            mainCount: team.mainPlayers?.length || 0,
            subCount: team.substitutes?.length || 0,
            isCaptain: team.captainId.toString() === user._id.toString(),
            eligible: (team.mainPlayers?.length || 0) === 4,
            stats: team.stats,
          }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth();
    const body = await parseSafeJson(request);
    const data = updateProfileSchema.parse(body);

    user.fullName = data.fullName;
    user.phone = data.phone;
    user.freeFireIgn = data.freeFireIgn;
    user.bio = data.bio || "";
    if (data.profileImage !== undefined) {
      user.profileImage = data.profileImage;
    }
    await user.save();

    return ok({ user: serializeUser(user) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE() {
  return fail("Account deletion requires administrator assistance.", 405);
}

