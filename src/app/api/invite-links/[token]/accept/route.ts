import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { MAX_MAIN_PLAYERS, MAX_SUBSTITUTES } from "@/lib/constants";
import { withTransaction } from "@/lib/db";
import { Team } from "@/models/Team";
import { TeamInvitation } from "@/models/TeamInvitation";
import { TeamInviteLink } from "@/models/TeamInviteLink";
import { TeamMembership } from "@/models/TeamMembership";
import { User } from "@/models/User";
import { createNotification } from "@/services/notifications";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const user = await requireAuth();
    const { token } = await context.params;
    if (!token || token.length < 16) {
      return fail("Invalid invite link.", 400);
    }

    if (user.role === "admin") {
      return fail("Administrators cannot join player squads.", 400);
    }

    const result = await withTransaction(async (session) => {
      const linkQuery = TeamInviteLink.findOne({ token });
      if (session) linkQuery.session(session);
      const link = await linkQuery;

      if (!link) {
        throw Object.assign(new Error("Invite link not found."), {
          status: 404,
        });
      }
      if (!link.isActive) {
        throw Object.assign(
          new Error("This invite link has been revoked or is no longer active."),
          { status: 400 }
        );
      }
      if (link.expiresAt < new Date()) {
        link.isActive = false;
        await link.save(session ? { session } : undefined);
        throw Object.assign(new Error("This invite link has expired."), {
          status: 400,
        });
      }
      if (link.usesCount >= link.maxUses) {
        link.isActive = false;
        await link.save(session ? { session } : undefined);
        throw Object.assign(
          new Error("This invite link has reached its maximum uses."),
          { status: 400 }
        );
      }

      const teamQuery = Team.findOne({ _id: link.teamId, status: "active" });
      if (session) teamQuery.session(session);
      const team = await teamQuery;
      if (!team) {
        throw Object.assign(new Error("This team is no longer active."), {
          status: 404,
        });
      }

      const freshUserQuery = User.findById(user._id);
      if (session) freshUserQuery.session(session);
      const freshUser = await freshUserQuery;
      if (!freshUser) {
        throw Object.assign(new Error("User not found."), { status: 404 });
      }

      const alreadyOnThisTeam =
        team.mainPlayers.some((m) => m.toString() === user._id.toString()) ||
        team.substitutes.some((s) => s.toString() === user._id.toString());
      if (alreadyOnThisTeam) {
        throw Object.assign(
          new Error("You are already a member of this team."),
          { status: 409 }
        );
      }

      if (freshUser.activeTeamId) {
        const otherActive = await Team.exists({
          _id: freshUser.activeTeamId,
          status: "active",
        }).session(session ?? null);
        if (otherActive) {
          throw Object.assign(
            new Error(
              "You already belong to another active team. Leave your current team before joining a new squad."
            ),
            { status: 409 }
          );
        }
      }

      if (link.role === "main") {
        if (team.mainPlayers.length >= MAX_MAIN_PLAYERS) {
          throw Object.assign(
            new Error("This team's main squad slots are already full."),
            { status: 409 }
          );
        }
        team.mainPlayers.push(user._id);
      } else {
        if (team.substitutes.length >= MAX_SUBSTITUTES) {
          throw Object.assign(
            new Error("This team's substitute slots are already full."),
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
            role: link.role,
            status: "active",
            joinedAt: new Date(),
            reason: "Joined via invite link",
          },
        ],
        session ? { session } : undefined
      );

      // Update link usage
      link.usesCount += 1;
      link.usedBy.push({ userId: user._id, joinedAt: new Date() });
      if (link.usesCount >= link.maxUses) {
        link.isActive = false;
      }
      await link.save(session ? { session } : undefined);

      // Cancel any other pending direct invitations for this user
      await TeamInvitation.updateMany(
        { invitedUserId: user._id, status: "pending" },
        { $set: { status: "cancelled", respondedAt: new Date() } },
        session ? { session } : undefined
      );

      await createNotification(
        {
          userId: team.captainId,
          type: "invite_accepted",
          title: "Player Joined via Invite Link!",
          message: `${user.freeFireIgn} (@${user.username}) joined ${team.name} [${team.tag}] as a ${
            link.role === "main" ? "main squad player" : "substitute"
          } using your invite link.`,
          link: "/dashboard/team",
        },
        session
      );

      return {
        teamId: team._id.toString(),
        teamName: team.name,
        teamTag: team.tag,
        role: link.role,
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
        error instanceof Error ? error.message : "Failed to join team",
        (error as { status: number }).status
      );
    }
    return handleApiError(error);
  }
}
