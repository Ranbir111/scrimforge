import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IAuditLog extends Document {
  _id: Types.ObjectId;
  action: string;
  entityType:
    | "user"
    | "team"
    | "scrim"
    | "registration"
    | "match"
    | "match_result"
    | "point_table"
    | "scoring_config"
    | "announcement"
    | "settings";
  entityId: string;
  scrimId?: Types.ObjectId | null;
  matchId?: Types.ObjectId | null;
  actorId: Types.ObjectId;
  actorName: string;
  actorRole: string;
  reason: string;
  previousData?: unknown;
  newData?: unknown;
  version?: number;
  ipAddress: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    action: { type: String, required: true, index: true },
    entityType: {
      type: String,
      enum: [
        "user",
        "team",
        "scrim",
        "registration",
        "match",
        "match_result",
        "point_table",
        "scoring_config",
        "announcement",
        "settings",
      ],
      required: true,
      index: true,
    },
    entityId: { type: String, required: true, index: true },
    scrimId: {
      type: Schema.Types.ObjectId,
      ref: "Scrim",
      default: null,
      index: true,
    },
    matchId: {
      type: Schema.Types.ObjectId,
      ref: "Match",
      default: null,
      index: true,
    },
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    reason: { type: String, default: "", maxlength: 500 },
    previousData: { type: Schema.Types.Mixed, default: null },
    newData: { type: Schema.Types.Mixed, default: null },
    version: { type: Number, default: null },
    ipAddress: { type: String, default: "unknown" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AuditLogSchema.index({ createdAt: -1 });

export const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog ||
  mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);

