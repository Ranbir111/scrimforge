import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { MAX_MAIN_PLAYERS, MAX_SUBSTITUTES } from "@/lib/constants";
import { withTransaction } from "@/lib/db";
import { isValidObjectId } from "@/lib/security";
import { Team } from "@/models/Team";
import { TeamInvitation } from "@/models/TeamInvitation";
import { TeamMembership } from "@/models/TeamMembership";
import { User } from "@/models/User";
import { createNotification } from "@/services/notifications";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid invitation ID.", 400);

    const body = await parseSafeJson<{ action?: string }>(request);
    const action = body.action;
    if (action !== "accept" && action !== "reject" && action !== "cancel") {
      return fail("Action must be accept, reject, or cancel.", 400);
    }

    const result = await withTransaction(async (session) => {
      const invQuery = TeamInvitation.findById(id);
      if (session) invQuery.session(session);
      const invite = await invQuery;

      if (!invite) {
        throw Object.assign(new Error("Invitation not found."), { status: 404 });
      }
      if (invite.status !== "pending") {
        throw Object.assign(
          new Error(`This invitation is already ${invite.status}.`),
          { status: 400 }
        );
      }

      if (action === "cancel") {
        const teamQuery = Team.findById(invite.teamId);
        if (session) teamQuery.session(session);
        const team = await teamQuery;
        if (
          !team ||
          (team.captainId.toString() !== user._id.toString() &&
            user.role !== "admin")
        ) {
          throw Object.assign(
            new Error("Only the team captain can cancel this invitation."),
            { status: 403 }
          );
        }
        invite.status = "cancelled";
        invite.respondedAt = new Date();
        await invite.save(session ? { session } : undefined);
        return { status: "cancelled" };
      }

      // Accept or reject requires being the invited player
      if (invite.invitedUserId.toString() !== user._id.toString()) {
        throw Object.assign(
          new Error("Only the invited player can respond to this invitation."),
          { status: 403 }
        );
      }

      if (invite.expiresAt < new Date()) {
        invite.status = "expired";
        invite.respondedAt = new Date();
        await invite.save(session ? { session } : undefined);
        throw Object.assign(new Error("This invitation has expired."), {
          status: 400,
        });
      }

      const teamQuery = Team.findOne({ _id: invite.teamId, status: "active" });
      if (session) teamQuery.session(session);
      const team = await teamQuery;
      if (!team) {
        invite.status = "cancelled";
        await invite.save(session ? { session } : undefined);
        throw Object.assign(
          new Error("This team is no longer active."),
          { status: 400 }
        );
      }

      if (action === "reject") {
        invite.status = "rejected";
        invite.respondedAt = new Date();
        await invite.save(session ? { session } : undefined);

        await createNotification(
          {
            userId: team.captainId,
            type: "invite_rejected",
            title: "Invitation Declined",
            message: `${user.freeFireIgn} (@${user.username}) declined the invitation to ${team.name}.`,
            link: "/dashboard/team",
          },
          session
        );
        return { status: "rejected" };
      }

      // ACCEPT flow inside transaction
      const freshUserQuery = User.findById(user._id);
      if (session) freshUserQuery.session(session);
      const freshUser = await freshUserQuery;
      if (!freshUser) {
        throw Object.assign(new Error("User not found."), { status: 404 });
      }

      if (freshUser.activeTeamId) {
        const existingActive = await Team.exists({
          _id: freshUser.activeTeamId,
          status: "active",
        }).session(session ?? null);
        if (existingActive) {
          throw Object.assign(
            new Error(
              "You already belong to an active team. Leave it before joining another squad."
            ),
            { status: 409 }
          );
        }
      }

      const isAlreadyMember =
        team.mainPlayers.some((m) => m.toString() === user._id.toString()) ||
        team.substitutes.some((s) => s.toString() === user._id.toString());
      if (isAlreadyMember) {
        throw Object.assign(
          new Error("You are already a member of this team."),
          { status: 409 }
        );
      }

      if (invite.role === "main") {
        if (team.mainPlayers.length >= MAX_MAIN_PLAYERS) {
          throw Object.assign(
            new Error("This team's main squad slots are now full."),
            { status: 409 }
          );
        }
        team.mainPlayers.push(user._id);
      } else {
        if (team.substitutes.length >= MAX_SUBSTITUTES) {
          throw Object.assign(
            new Error("This team's substitute slots are now full."),
            { status: 409 }
          );
        }
        team.substitutes.push(user._id);
      }

      await team.save(session ? { session } : undefined);

      freshUser.activeTeamId = team._id;
      await freshUser.save(session ? { session } : undefined);

      await TeamMembership.create(
        [
          {
            teamId: team._id,
            userId: user._id,
            role: invite.role,
            status: "active",
            joinedAt: new Date(),
          },
        ],
        session ? { session } : undefined
      );

      invite.status = "accepted";
      invite.respondedAt = new Date();
      await invite.save(session ? { session } : undefined);

      // Cancel any other pending invitations for this player
      await TeamInvitation.updateMany(
        {
          invitedUserId: user._id,
          status: "pending",
          _id: { $ne: invite._id },
        },
        { $set: { status: "cancelled", respondedAt: new Date() } },
        session ? { session } : undefined
      );

      await createNotification(
        {
          userId: team.captainId,
          type: "invite_accepted",
          title: "Player Joined Your Squad!",
          message: `${user.freeFireIgn} (@${user.username}) accepted your invite to ${team.name} [${team.tag}].`,
          link: "/dashboard/team",
        },
        session
      );

      return {
        status: "accepted",
        teamId: team._id.toString(),
        eligible: team.mainPlayers.length === MAX_MAIN_PLAYERS,
      };
    });

    return ok(result);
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

