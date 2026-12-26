import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { escapeRegex, isValidObjectId } from "@/lib/security";
import { TeamInvitation } from "@/models/TeamInvitation";
import { User } from "@/models/User";

export async function GET(request: NextRequest) {
  try {
    const currentUser = await requireAuth();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const teamId = searchParams.get("teamId")?.trim() || "";

    if (q.length < 2) return ok({ players: [] });

    await connectDB();
    const rx = new RegExp(escapeRegex(q), "i");
    const users = await User.find({
      _id: { $ne: currentUser._id },
      isActive: true,
      role: { $ne: "admin" },
      $or: [
        { username: rx },
        { freeFireUid: rx },
        { freeFireIgn: rx },
        { fullName: rx },
      ],
    })
      .select("username fullName freeFireIgn freeFireUid profileImage activeTeamId")
      .limit(10)
      .lean();

    const invitedSet = new Set<string>();
    if (teamId && isValidObjectId(teamId) && users.length > 0) {
      const pending = await TeamInvitation.find({
        teamId,
        invitedUserId: { $in: users.map((u) => u._id) },
        status: "pending",
        expiresAt: { $gt: new Date() },
      })
        .select("invitedUserId")
        .lean();
      for (const inv of pending) {
        invitedSet.add(inv.invitedUserId.toString());
      }
    }

    return ok({
      players: users.map((u) => ({
        id: u._id.toString(),
        username: u.username,
        fullName: u.fullName,
        freeFireIgn: u.freeFireIgn,
        freeFireUid: u.freeFireUid,
        profileImage: u.profileImage || "",
        hasTeam: Boolean(u.activeTeamId),
        alreadyInvited: invitedSet.has(u._id.toString()),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
