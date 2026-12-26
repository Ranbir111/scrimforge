import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { INVITATION_EXPIRY_DAYS, MAX_MAIN_PLAYERS, MAX_SUBSTITUTES } from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/security";
import { invitePlayerSchema } from "@/lib/validation";
import { Team } from "@/models/Team";
import { TeamInvitation } from "@/models/TeamInvitation";
import { User } from "@/models/User";
import { createNotification } from "@/services/notifications";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid team ID.", 400);

    const body = await parseSafeJson(request);
    const data = invitePlayerSchema.parse(body);

    await connectDB();
    const team = await Team.findOne({ _id: id, status: "active" });
    if (!team) return fail("Active team not found.", 404);

    if (team.captainId.toString() !== user._id.toString() && user.role !== "admin") {
      return fail("Only the team captain can invite players.", 403);
    }

    if (data.role === "main" && team.mainPlayers.length >= MAX_MAIN_PLAYERS) {
      return fail(
        `Main squad is already full (${MAX_MAIN_PLAYERS} players). Invite as a substitute instead.`,
        400
      );
    }

    if (data.role === "substitute" && team.substitutes.length >= MAX_SUBSTITUTES) {
      return fail(
        `Substitute slots are already full (maximum ${MAX_SUBSTITUTES} substitutes).`,
        400
      );
    }

    const rawId = data.identifier.trim();
    const targetUser = await User.findOne({
      $or: [
        { usernameLower: rawId.toLowerCase() },
        { freeFireUid: rawId },
      ],
      isActive: true,
    });

    if (!targetUser) {
      return fail(
        "No active player found with that username or Free Fire UID.",
        404
      );
    }

    if (targetUser.role === "admin") {
      return fail("Administrators cannot be invited to player squads.", 400);
    }

    const memberIds = new Set([
      ...team.mainPlayers.map((m) => m.toString()),
      ...team.substitutes.map((s) => s.toString()),
    ]);
    if (memberIds.has(targetUser._id.toString())) {
      return fail("This player is already on your team roster.", 409);
    }

    if (targetUser.activeTeamId) {
      const otherTeam = await Team.exists({
        _id: targetUser.activeTeamId,
        status: "active",
      });
      if (otherTeam) {
        return fail(
          "This player already belongs to another active team.",
          409
        );
      }
    }

    const existingInvite = await TeamInvitation.findOne({
      teamId: team._id,
      invitedUserId: targetUser._id,
      status: "pending",
    });
    if (existingInvite) {
      return fail(
        "A pending invitation has already been sent to this player.",
        409
      );
    }

    const expiresAt = new Date(
      Date.now() + INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
    );

    const invitation = await TeamInvitation.create({
      teamId: team._id,
      invitedBy: user._id,
      invitedUserId: targetUser._id,
      role: data.role,
      status: "pending",
      message: data.message || "",
      expiresAt,
    });

    await createNotification({
      userId: targetUser._id,
      type: "team_invite",
      title: `Team Invitation: ${team.name} [${team.tag}]`,
      message: `${user.freeFireIgn} invited you to join ${team.name} as a ${
        data.role === "main" ? "main squad player" : "substitute"
      }.`,
      link: "/dashboard/invitations",
      metadata: { teamId: team._id.toString(), invitationId: invitation._id.toString() },
    });

    return ok(
      {
        invitation: {
          id: invitation._id.toString(),
          role: invitation.role,
          status: invitation.status,
          expiresAt: invitation.expiresAt,
          invitedUser: {
            id: targetUser._id.toString(),
            username: targetUser.username,
            freeFireIgn: targetUser.freeFireIgn,
            freeFireUid: targetUser.freeFireUid,
          },
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}

