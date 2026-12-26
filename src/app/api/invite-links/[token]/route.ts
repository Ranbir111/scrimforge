import { NextRequest } from "next/server";
import { fail, handleApiError, ok } from "@/lib/api";
import { MAX_MAIN_PLAYERS, MAX_SUBSTITUTES } from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { TeamInviteLink } from "@/models/TeamInviteLink";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    if (!token || token.length < 16) {
      return fail("Invalid invite link.", 400);
    }

    await connectDB();
    const link = await TeamInviteLink.findOne({ token })
      .populate({
        path: "teamId",
        select:
          "teamCode name tag logo description captainId mainPlayers substitutes status",
        populate: {
          path: "captainId",
          select: "username freeFireIgn",
        },
      })
      .lean();

    if (!link || !link.teamId) {
      return fail("This invite link is invalid or no longer exists.", 404);
    }

    const team = link.teamId as unknown as {
      _id: { toString(): string };
      teamCode: string;
      name: string;
      tag: string;
      logo: string;
      description: string;
      status: string;
      mainPlayers?: unknown[];
      substitutes?: unknown[];
      captainId?: { username: string; freeFireIgn: string } | null;
    };

    const mainCount = team.mainPlayers?.length || 0;
    const subCount = team.substitutes?.length || 0;
    const now = new Date();
    const expired = new Date(link.expiresAt) < now;
    const exhausted = link.usesCount >= link.maxUses;
    const roleFull =
      link.role === "main"
        ? mainCount >= MAX_MAIN_PLAYERS
        : subCount >= MAX_SUBSTITUTES;
    const teamActive = team.status === "active";

    const invalidReason = !teamActive
      ? "This team has been disbanded."
      : !link.isActive
      ? "This invite link has been revoked."
      : expired
      ? "This invite link has expired."
      : exhausted
      ? "This invite link has reached its maximum uses."
      : roleFull
      ? `All ${link.role === "main" ? "main squad" : "substitute"} slots are currently full.`
      : null;

    return ok({
      invite: {
        role: link.role,
        maxUses: link.maxUses,
        usesCount: link.usesCount,
        remainingUses: Math.max(0, link.maxUses - link.usesCount),
        expiresAt: link.expiresAt,
        usable: invalidReason === null,
        invalidReason,
      },
      team: {
        id: team._id.toString(),
        teamCode: team.teamCode,
        name: team.name,
        tag: team.tag,
        logo: team.logo || "",
        description: team.description || "",
        mainCount,
        subCount,
        captain: team.captainId
          ? {
              username: team.captainId.username,
              freeFireIgn: team.captainId.freeFireIgn,
            }
          : null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
