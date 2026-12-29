import type mongoose from "mongoose";
import { Scrim, type IScrim } from "@/models/Scrim";
import { ScrimRegistration } from "@/models/ScrimRegistration";
import { notifyTeamMembers } from "./notifications";

/**
 * Combines a scrim's date and HH:mm matchStartTime into a single Date.
 */
export function getScrimStartDateTime(
  date: Date | string,
  matchStartTime: string
): Date {
  const base = new Date(date);
  if (Number.isNaN(base.getTime())) return new Date();

  const match = /^(\d{1,2}):(\d{2})/.exec(matchStartTime.trim());
  if (!match) return base;

  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));

  const combined = new Date(base);
  combined.setHours(hours, minutes, 0, 0);
  return combined;
}

const ACTIVE_PRE_START_STATUSES = [
  "registration_open",
  "registration_closed",
  "upcoming",
] as const;

/**
 * Evaluates and applies automatic lifecycle transitions for a single scrim:
 * 1. If start time has arrived:
 *    - If approved teams < minTeamSlots -> automatically CANCELLED.
 *    - If approved teams >= minTeamSlots -> automatically ONGOING (begins at given time, registration closed).
 * 2. If registration deadline has passed (before start time):
 *    - If approved + pending teams < minTeamSlots -> automatically CANCELLED (cannot reach minimum).
 *    - Otherwise if still registration_open -> automatically REGISTRATION_CLOSED.
 */
export async function syncScrimLifecycle(
  scrim: Pick<
    IScrim,
    | "_id"
    | "name"
    | "status"
    | "startMode"
    | "date"
    | "matchStartTime"
    | "registrationDeadline"
    | "minTeamSlots"
    | "cancellationReason"
    | "cancelledAt"
  >,
  session?: mongoose.ClientSession | null
): Promise<{
  status: IScrim["status"];
  cancellationReason: string;
  cancelledAt: Date | null;
}> {
  const currentStatus = scrim.status;
  const fallback = {
    status: currentStatus,
    cancellationReason: scrim.cancellationReason || "",
    cancelledAt: scrim.cancelledAt ?? null,
  };

  if (
    !ACTIVE_PRE_START_STATUSES.includes(
      currentStatus as (typeof ACTIVE_PRE_START_STATUSES)[number]
    )
  ) {
    return fallback;
  }

  const now = new Date();
  const startAt = getScrimStartDateTime(scrim.date, scrim.matchStartTime);
  const deadline = new Date(scrim.registrationDeadline);
  const minTeams = Math.max(2, scrim.minTeamSlots || 2);

  const hasStarted = now >= startAt;
  const deadlinePassed = now > deadline;

  if (!hasStarted && !deadlinePassed) {
    return fallback;
  }

  const countQuery = ScrimRegistration.aggregate([
    {
      $match: {
        scrimId: scrim._id,
        status: { $in: ["approved", "pending"] },
      },
    },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  if (session) countQuery.session(session);
  const counts = await countQuery;

  let approvedCount = 0;
  let pendingCount = 0;
  for (const row of counts) {
    if (row._id === "approved") approvedCount = row.count;
    if (row._id === "pending") pendingCount = row.count;
  }

  // Case 1: Match start time has arrived
  if (hasStarted) {
    if (approvedCount < minTeams) {
      const reason = `Automatically cancelled: only ${approvedCount}/${minTeams} minimum approved squads registered before match start time.`;
      const updated = await Scrim.findOneAndUpdate(
        {
          _id: scrim._id,
          status: { $in: [...ACTIVE_PRE_START_STATUSES] },
        },
        {
          $set: {
            status: "cancelled",
            cancellationReason: reason,
            cancelledAt: now,
          },
        },
        { new: true, ...(session ? { session } : {}) }
      );

      if (updated) {
        await notifyAutoCancelled(scrim._id, scrim.name, reason, session);
      }

      return {
        status: "cancelled",
        cancellationReason: reason,
        cancelledAt: now,
      };
    }

    // Enough teams registered:
    // - If startMode is "manual", close registration if still open and wait for admin to start manually.
    // - If startMode is "auto" (default), transition automatically to "ongoing".
    if (scrim.startMode === "manual") {
      if (currentStatus === "registration_open") {
        await Scrim.findOneAndUpdate(
          { _id: scrim._id, status: "registration_open" },
          { $set: { status: "registration_closed" } },
          { new: true, ...(session ? { session } : {}) }
        );
        return {
          status: "registration_closed",
          cancellationReason: "",
          cancelledAt: null,
        };
      }
      return fallback;
    }

    await Scrim.findOneAndUpdate(
      {
        _id: scrim._id,
        status: { $in: [...ACTIVE_PRE_START_STATUSES] },
      },
      { $set: { status: "ongoing" } },
      { new: true, ...(session ? { session } : {}) }
    );

    return {
      status: "ongoing",
      cancellationReason: "",
      cancelledAt: null,
    };
  }

  // Case 2: Registration deadline passed (before start time)
  const totalPossible = approvedCount + pendingCount;
  if (totalPossible < minTeams) {
    const reason = `Automatically cancelled: only ${totalPossible}/${minTeams} minimum squads registered before the registration deadline.`;
    const updated = await Scrim.findOneAndUpdate(
      {
        _id: scrim._id,
        status: { $in: [...ACTIVE_PRE_START_STATUSES] },
      },
      {
        $set: {
          status: "cancelled",
          cancellationReason: reason,
          cancelledAt: now,
        },
      },
      { new: true, ...(session ? { session } : {}) }
    );

    if (updated) {
      await notifyAutoCancelled(scrim._id, scrim.name, reason, session);
    }

    return {
      status: "cancelled",
      cancellationReason: reason,
      cancelledAt: now,
    };
  }

  if (currentStatus === "registration_open") {
    await Scrim.findOneAndUpdate(
      { _id: scrim._id, status: "registration_open" },
      { $set: { status: "registration_closed" } },
      { new: true, ...(session ? { session } : {}) }
    );
    return {
      status: "registration_closed",
      cancellationReason: "",
      cancelledAt: null,
    };
  }

  return fallback;
}

async function notifyAutoCancelled(
  scrimId: mongoose.Types.ObjectId,
  scrimName: string,
  reason: string,
  session?: mongoose.ClientSession | null
) {
  const regsQuery = ScrimRegistration.find({
    scrimId,
    status: { $in: ["approved", "pending"] },
  }).select("teamId");
  if (session) regsQuery.session(session);
  const regs = await regsQuery.lean();

  if (regs.length === 0) return;

  await notifyTeamMembers(
    regs.map((r) => r.teamId),
    {
      type: "schedule_update",
      title: `Scrim Cancelled: ${scrimName}`,
      message: reason,
      link: `/scrims/${scrimId.toString()}`,
    },
    session
  );
}

/**
 * Batch-syncs all active pre-start scrims whose deadline or date may have been reached.
 */
export async function syncAllPendingScrimLifecycles(): Promise<void> {
  const candidates = await Scrim.find({
    status: { $in: [...ACTIVE_PRE_START_STATUSES] },
  })
    .select(
      "_id name status startMode date matchStartTime registrationDeadline minTeamSlots cancellationReason cancelledAt"
    )
    .lean();

  const now = new Date();
  for (const s of candidates) {
    const startAt = getScrimStartDateTime(s.date, s.matchStartTime);
    const deadline = new Date(s.registrationDeadline);
    if (now >= startAt || now > deadline) {
      await syncScrimLifecycle(s);
    }
  }
}
