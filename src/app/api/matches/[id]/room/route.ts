import { NextRequest } from "next/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getClientIp, isValidObjectId } from "@/lib/security";
import { matchRoomSchema } from "@/lib/validation";
import { Match } from "@/models/Match";
import { Scrim } from "@/models/Scrim";
import { ScrimRegistration } from "@/models/ScrimRegistration";
import { recordAudit } from "@/services/audit";
import { notifyTeamMembers } from "@/services/notifications";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid match ID.", 400);

    await connectDB();
    const match = await Match.findById(id)
      .select("+roomId +roomPassword +roomInstructions")
      .lean();
    if (!match) return fail("Match not found.", 404);

    const isAdmin = user.role === "admin";
    if (!isAdmin) {
      // Must belong to an APPROVED participating team (either current active roster or snapshot)
      const approvedReg = await ScrimRegistration.findOne({
        scrimId: match.scrimId,
        status: "approved",
        $or: [
          ...(user.activeTeamId ? [{ teamId: user.activeTeamId }] : []),
          { "rosterSnapshot.mainPlayers.userId": user._id },
          { "rosterSnapshot.substitutes.userId": user._id },
        ],
      }).lean();

      if (!approvedReg) {
        return fail(
          "Room credentials are restricted to approved participating teams only.",
          403
        );
      }

      const now = new Date();
      const releaseReady =
        match.roomReleased ||
        (match.roomReleaseAt && new Date(match.roomReleaseAt) <= now);

      if (!releaseReady) {
        return ok({
          released: false,
          roomReleaseAt: match.roomReleaseAt,
          message: match.roomReleaseAt
            ? "Room credentials will unlock at the scheduled release time."
            : "Room credentials have not been released by the administrator yet.",
        });
      }
    }

    return ok({
      released: match.roomReleased,
      roomReleaseAt: match.roomReleaseAt,
      room: {
        matchId: match._id.toString(),
        matchNumber: match.matchNumber,
        name: match.name,
        map: match.map,
        scheduledDate: match.scheduledDate,
        scheduledTime: match.scheduledTime,
        roomId: match.roomId || "",
        roomPassword: match.roomPassword || "",
        roomInstructions: match.roomInstructions || "",
        updatedAt: match.roomUpdatedAt,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid match ID.", 400);

    const body = await parseSafeJson(request);
    const data = matchRoomSchema.parse(body);

    await connectDB();
    const match = await Match.findById(id).select(
      "+roomId +roomPassword +roomInstructions"
    );
    if (!match) return fail("Match not found.", 404);

    const wasReleased = match.roomReleased;
    match.roomId = data.roomId;
    match.roomPassword = data.roomPassword;
    match.roomInstructions = data.roomInstructions || "";
    if (data.map) match.map = data.map;
    if (data.scheduledDate) match.scheduledDate = new Date(data.scheduledDate);
    if (data.scheduledTime !== undefined) match.scheduledTime = data.scheduledTime;
    match.roomReleaseAt = data.roomReleaseAt
      ? new Date(data.roomReleaseAt)
      : null;
    match.roomReleased = data.roomReleased;
    match.roomUpdatedBy = admin._id;
    match.roomUpdatedAt = new Date();
    await match.save();

    if (data.roomReleased && !wasReleased) {
      const [scrim, approvedRegs] = await Promise.all([
        Scrim.findById(match.scrimId).select("name").lean(),
        ScrimRegistration.find({
          scrimId: match.scrimId,
          status: "approved",
        })
          .select("teamId")
          .lean(),
      ]);

      await notifyTeamMembers(
        approvedRegs.map((r) => r.teamId),
        {
          type: "room_ready",
          title: `Room Ready: ${match.name}`,
          message: `Room ID & Password for ${scrim?.name || "your scrim"} (${match.name}) are now available in your Match Schedule.`,
          link: "/dashboard/schedule",
        }
      );
    }

    await recordAudit({
      action: "match_room_updated",
      entityType: "match",
      entityId: match._id.toString(),
      scrimId: match.scrimId,
      matchId: match._id,
      actor: admin,
      newData: {
        roomReleased: match.roomReleased,
        roomReleaseAt: match.roomReleaseAt,
        hasCredentials: Boolean(match.roomId),
      },
      ipAddress: getClientIp(request),
    });

    return ok({
      updated: true,
      roomReleased: match.roomReleased,
      roomReleaseAt: match.roomReleaseAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

