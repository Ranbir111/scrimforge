import { requireAuth } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Team } from "@/models/Team";
import { TeamInvitation } from "@/models/TeamInvitation";
import { TeamMembership } from "@/models/TeamMembership";

export async function GET() {
  try {
    const user = await requireAuth();
    await connectDB();

    if (!user.activeTeamId) {
      return ok({ team: null, invitations: [], history: [] });
    }

    const team = await Team.findOne({ _id: user.activeTeamId, status: "active" })
      .populate("captainId", "username fullName freeFireIgn freeFireUid profileImage")
      .populate("mainPlayers", "username fullName freeFireIgn freeFireUid profileImage role")
      .populate("substitutes", "username fullName freeFireIgn freeFireUid profileImage role")
      .lean();

    if (!team) {
      return ok({ team: null, invitations: [], history: [] });
    }

    const [invitations, history] = await Promise.all([
      TeamInvitation.find({ teamId: team._id, status: "pending" })
        .populate("invitedUserId", "username fullName freeFireIgn freeFireUid profileImage")
        .sort({ createdAt: -1 })
        .lean(),
      TeamMembership.find({ teamId: team._id })
        .populate("userId", "username fullName freeFireIgn freeFireUid")
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    const formatMember = (m: unknown) => {
      const u = m as {
        _id: { toString(): string };
        username: string;
        fullName: string;
        freeFireIgn: string;
        freeFireUid: string;
        profileImage?: string;
      };
      return {
        id: u._id.toString(),
        username: u.username,
        fullName: u.fullName,
        freeFireIgn: u.freeFireIgn,
        freeFireUid: u.freeFireUid,
        profileImage: u.profileImage || "",
      };
    };

    const captainId =
      (team.captainId as unknown as { _id: { toString(): string } })._id?.toString() ??
      team.captainId.toString();

    return ok({
      team: {
        id: team._id.toString(),
        teamCode: team.teamCode,
        name: team.name,
        tag: team.tag,
        logo: team.logo,
        description: team.description,
        status: team.status,
        captainId,
        isCaptain: captainId === user._id.toString(),
        captain: formatMember(team.captainId),
        mainPlayers: (team.mainPlayers || []).map(formatMember),
        substitutes: (team.substitutes || []).map(formatMember),
        eligible: (team.mainPlayers || []).length === 4,
        stats: team.stats,
        createdAt: team.createdAt,
      },
      invitations: invitations.map((inv) => ({
        id: inv._id.toString(),
        role: inv.role,
        status: inv.status,
        message: inv.message,
        expiresAt: inv.expiresAt,
        createdAt: inv.createdAt,
        invitedUser: formatMember(inv.invitedUserId),
      })),
      history: history.map((h) => ({
        id: h._id.toString(),
        role: h.role,
        status: h.status,
        joinedAt: h.joinedAt,
        leftAt: h.leftAt,
        reason: h.reason,
        user: h.userId
          ? {
              username: (h.userId as unknown as { username: string }).username,
              freeFireIgn: (h.userId as unknown as { freeFireIgn: string }).freeFireIgn,
              freeFireUid: (h.userId as unknown as { freeFireUid: string }).freeFireUid,
            }
          : null,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

