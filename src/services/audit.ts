import type mongoose from "mongoose";
import { AuditLog, type IAuditLog } from "@/models/AuditLog";
import type { IUser } from "@/models/User";

interface RecordAuditInput {
  action: string;
  entityType: IAuditLog["entityType"];
  entityId: string;
  scrimId?: string | mongoose.Types.ObjectId | null;
  matchId?: string | mongoose.Types.ObjectId | null;
  actor: Pick<IUser, "_id" | "username" | "fullName" | "role">;
  reason?: string;
  previousData?: unknown;
  newData?: unknown;
  version?: number;
  ipAddress?: string;
}

export async function recordAudit(
  input: RecordAuditInput,
  session?: mongoose.ClientSession | null
) {
  await AuditLog.create(
    [
      {
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        scrimId: input.scrimId ?? null,
        matchId: input.matchId ?? null,
        actorId: input.actor._id,
        actorName: `${input.actor.fullName} (@${input.actor.username})`,
        actorRole: input.actor.role,
        reason: input.reason || "",
        previousData: input.previousData ?? null,
        newData: input.newData ?? null,
        version: input.version ?? undefined,
        ipAddress: input.ipAddress || "unknown",
      },
    ],
    session ? { session } : undefined
  );
}

