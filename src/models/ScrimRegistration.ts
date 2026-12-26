import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import { REGISTRATION_STATUSES, type RegistrationStatus } from "@/lib/constants";

export interface IRosterPlayerSnapshot {
  userId: Types.ObjectId;
  username: string;
  fullName: string;
  freeFireIgn: string;
  freeFireUid: string;
  role: "captain" | "main" | "substitute";
}

export interface IRosterSnapshot {
  teamName: string;
  teamTag: string;
  teamCode: string;
  teamLogo: string;
  captain: IRosterPlayerSnapshot;
  mainPlayers: IRosterPlayerSnapshot[];
  substitutes: IRosterPlayerSnapshot[];
  capturedAt: Date;
}

export interface IScrimRegistration extends Document {
  _id: Types.ObjectId;
  scrimId: Types.ObjectId;
  teamId: Types.ObjectId;
  registeredBy: Types.ObjectId;
  status: RegistrationStatus;
  rosterSnapshot: IRosterSnapshot;
  reviewedBy?: Types.ObjectId | null;
  reviewedAt?: Date | null;
  reviewNote?: string;
  cancelledAt?: Date | null;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RosterPlayerSchema = new Schema<IRosterPlayerSnapshot>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    username: { type: String, required: true },
    fullName: { type: String, required: true },
    freeFireIgn: { type: String, required: true },
    freeFireUid: { type: String, required: true },
    role: {
      type: String,
      enum: ["captain", "main", "substitute"],
      required: true,
    },
  },
  { _id: false }
);

const RosterSnapshotSchema = new Schema<IRosterSnapshot>(
  {
    teamName: { type: String, required: true },
    teamTag: { type: String, required: true },
    teamCode: { type: String, required: true },
    teamLogo: { type: String, default: "" },
    captain: { type: RosterPlayerSchema, required: true },
    mainPlayers: { type: [RosterPlayerSchema], required: true },
    substitutes: { type: [RosterPlayerSchema], default: [] },
    capturedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ScrimRegistrationSchema = new Schema<IScrimRegistration>(
  {
    scrimId: {
      type: Schema.Types.ObjectId,
      ref: "Scrim",
      required: true,
      index: true,
    },
    teamId: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },
    registeredBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: REGISTRATION_STATUSES,
      default: "pending",
      index: true,
    },
    rosterSnapshot: { type: RosterSnapshotSchema, required: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, default: "", maxlength: 500 },
    cancelledAt: { type: Date, default: null },
    cancellationReason: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true }
);

// One registration per team per scrim — no duplicate team registrations
ScrimRegistrationSchema.index({ scrimId: 1, teamId: 1 }, { unique: true });

export const ScrimRegistration: Model<IScrimRegistration> =
  mongoose.models.ScrimRegistration ||
  mongoose.model<IScrimRegistration>(
    "ScrimRegistration",
    ScrimRegistrationSchema
  );

