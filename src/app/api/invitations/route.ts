import { requireAuth } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { TeamInvitation } from "@/models/TeamInvitation";

export async function GET() {
  try {
    const user = await requireAuth();
    await connectDB();

    // Auto-mark expired invitations
    await TeamInvitation.updateMany(
      {
        invitedUserId: user._id,
        status: "pending",
        expiresAt: { $lt: new Date() },
      },
      { $set: { status: "expired" } }
    );

    const invitations = await TeamInvitation.find({
      invitedUserId: user._id,
    })
      .populate("teamId", "name tag teamCode logo mainPlayers substitutes status")
      .populate("invitedBy", "username freeFireIgn")
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return ok({
      invitations: invitations.map((inv) => {
        const team = inv.teamId as unknown as {
          _id: { toString(): string };
          name: string;
          tag: string;
          teamCode: string;
          logo: string;
          mainPlayers?: unknown[];
          substitutes?: unknown[];
          status: string;
        } | null;
        const sender = inv.invitedBy as unknown as {
          username: string;
          freeFireIgn: string;
        } | null;

        return {
          id: inv._id.toString(),
          role: inv.role,
          status: inv.status,
          message: inv.message,
          expiresAt: inv.expiresAt,
          createdAt: inv.createdAt,
          respondedAt: inv.respondedAt,
          invitedBy: sender
            ? { username: sender.username, freeFireIgn: sender.freeFireIgn }
            : null,
          team: team
            ? {
                id: team._id.toString(),
                name: team.name,
                tag: team.tag,
                teamCode: team.teamCode,
                logo: team.logo || "",
                mainCount: team.mainPlayers?.length || 0,
                subCount: team.substitutes?.length || 0,
                status: team.status,
              }
            : null,
        };
      }),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

