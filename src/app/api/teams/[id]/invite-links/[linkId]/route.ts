import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/security";
import { Team } from "@/models/Team";
import { TeamInviteLink } from "@/models/TeamInviteLink";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string; linkId: string }> }
) {
  try {
    const user = await requireAuth();
    const { id, linkId } = await context.params;
    if (!isValidObjectId(id) || !isValidObjectId(linkId)) {
      return fail("Invalid ID.", 400);
    }

    await connectDB();
    const team = await Team.findById(id).select("captainId").lean();
    if (!team) return fail("Team not found.", 404);

    if (
      team.captainId.toString() !== user._id.toString() &&
      user.role !== "admin"
    ) {
      return fail("Only the team captain can revoke invite links.", 403);
    }

    const updated = await TeamInviteLink.findOneAndUpdate(
      { _id: linkId, teamId: id },
      { $set: { isActive: false } },
      { new: true }
    );
    if (!updated) return fail("Invite link not found.", 404);

    return ok({ revoked: true });
  } catch (error) {
    return handleApiError(error);
  }
}
