import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { withTransaction } from "@/lib/db";
import { isValidObjectId } from "@/lib/security";
import { Team } from "@/models/Team";
import { TeamMembership } from "@/models/TeamMembership";
import { User } from "@/models/User";
import { createNotification } from "@/services/notifications";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  try {
    const actor = await requireAuth();
    const { id, userId } = await context.params;
    if (!isValidObjectId(id) || !isValidObjectId(userId)) {
      return fail("Invalid team or user ID.", 400);
    }

    await withTransaction(async (session) => {
      const teamQuery = Team.findOne({ _id: id, status: "active" });
      if (session) teamQuery.session(session);
      const team = await teamQuery;
      if (!team) {
        throw Object.assign(new Error("Team not found."), { status: 404 });
      }

      const isCaptain = team.captainId.toString() === actor._id.toString();
      const isSelf = actor._id.toString() === userId;

      if (!isCaptain && !isSelf && actor.role !== "admin") {
        throw Object.assign(
          new Error("You do not have permission to remove this member."),
          { status: 403 }
        );
      }

      if (team.captainId.toString() === userId) {
        throw Object.assign(
          new Error("The team captain cannot be removed. Disband the team instead."),
          { status: 400 }
        );
      }

      const wasMain = team.mainPlayers.some((m) => m.toString() === userId);
      const wasSub = team.substitutes.some((s) => s.toString() === userId);

      if (!wasMain && !wasSub) {
        throw Object.assign(new Error("Player is not on this team."), {
          status: 404,
        });
      }

      team.mainPlayers = team.mainPlayers.filter((m) => m.toString() !== userId);
      team.substitutes = team.substitutes.filter((s) => s.toString() !== userId);
      await team.save(session ? { session } : undefined);

      await User.updateOne(
        { _id: userId, activeTeamId: team._id },
        { $set: { activeTeamId: null } },
        session ? { session } : undefined
      );

      await TeamMembership.updateMany(
        { teamId: team._id, userId, status: "active" },
        {
          $set: {
            status: isSelf ? "left" : "removed",
            leftAt: new Date(),
            removedBy: isSelf ? null : actor._id,
            reason: isSelf ? "Left voluntarily" : "Removed by captain/admin",
          },
        },
        session ? { session } : undefined
      );

      if (!isSelf) {
        await createNotification(
          {
            userId,
            type: "team_update",
            title: `Removed from ${team.name}`,
            message: `You were removed from ${team.name} [${team.tag}].`,
            link: "/dashboard/team",
          },
          session
        );
      }
    });

    return ok({ removed: true });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof (error as { status: unknown }).status === "number"
    ) {
      return fail(
        error instanceof Error ? error.message : "Failed",
        (error as { status: number }).status
      );
    }
    return handleApiError(error);
  }
}

