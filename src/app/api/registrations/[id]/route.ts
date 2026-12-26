import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { withTransaction } from "@/lib/db";
import { getClientIp, isValidObjectId } from "@/lib/security";
import { Scrim } from "@/models/Scrim";
import { ScrimRegistration } from "@/models/ScrimRegistration";
import { recordAudit } from "@/services/audit";
import { notifyTeamMembers } from "@/services/notifications";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid registration ID.", 400);

    const body = await parseSafeJson<{ action?: string; reviewNote?: string }>(
      request
    );
    const action = body.action;
    if (action !== "approve" && action !== "reject") {
      return fail("Action must be approve or reject.", 400);
    }

    const updated = await withTransaction(async (session) => {
      const regQuery = ScrimRegistration.findById(id);
      if (session) regQuery.session(session);
      const reg = await regQuery;
      if (!reg) {
        throw Object.assign(new Error("Registration not found."), {
          status: 404,
        });
      }

      const scrimQuery = Scrim.findById(reg.scrimId);
      if (session) scrimQuery.session(session);
      const scrim = await scrimQuery;
      if (!scrim) {
        throw Object.assign(new Error("Associated scrim not found."), {
          status: 404,
        });
      }

      const previousStatus = reg.status;

      if (action === "approve") {
        if (previousStatus !== "approved") {
          const approvedCount = await ScrimRegistration.countDocuments({
            scrimId: scrim._id,
            status: "approved",
          }).session(session ?? null);

          if (approvedCount >= scrim.maxTeamSlots) {
            throw Object.assign(
              new Error(
                `Cannot approve: scrim already has ${scrim.maxTeamSlots}/${scrim.maxTeamSlots} approved teams.`
              ),
              { status: 409 }
            );
          }
        }
        reg.status = "approved";
      } else {
        reg.status = "rejected";
      }

      reg.reviewedBy = admin._id;
      reg.reviewedAt = new Date();
      reg.reviewNote = body.reviewNote?.trim() || "";
      await reg.save(session ? { session } : undefined);

      await notifyTeamMembers(
        [reg.teamId],
        {
          type:
            action === "approve"
              ? "registration_approved"
              : "registration_rejected",
          title:
            action === "approve"
              ? `Approved: ${scrim.name}`
              : `Registration Rejected: ${scrim.name}`,
          message:
            action === "approve"
              ? `${reg.rosterSnapshot.teamName} [${reg.rosterSnapshot.teamTag}] has been approved to compete in ${scrim.name}!`
              : `${reg.rosterSnapshot.teamName} registration for ${scrim.name} was rejected.${
                  reg.reviewNote ? ` Reason: ${reg.reviewNote}` : ""
                }`,
          link: `/scrims/${scrim._id}`,
        },
        session
      );

      await recordAudit(
        {
          action:
            action === "approve"
              ? "registration_approved"
              : "registration_rejected",
          entityType: "registration",
          entityId: reg._id.toString(),
          scrimId: scrim._id,
          actor: admin,
          reason: reg.reviewNote,
          previousData: { status: previousStatus },
          newData: { status: reg.status },
          ipAddress: getClientIp(request),
        },
        session
      );

      return reg;
    });

    return ok({
      registration: {
        id: updated._id.toString(),
        status: updated.status,
        reviewNote: updated.reviewNote,
        reviewedAt: updated.reviewedAt,
      },
    });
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

