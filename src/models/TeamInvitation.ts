import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ITeamInvitation extends Document {
  _id: Types.ObjectId;
  teamId: Types.ObjectId;
  invitedBy: Types.ObjectId;
  invitedUserId: Types.ObjectId;
  role: "main" | "substitute";
  status: "pending" | "accepted" | "rejected" | "cancelled" | "expired";
  message: string;
  expiresAt: Date;
  respondedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const TeamInvitationSchema = new Schema<ITeamInvitation>(
  {
    teamId: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    invitedUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["main", "substitute"],
      default: "main",
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "cancelled", "expired"],
      default: "pending",
      index: true,
    },
    message: { type: String, default: "", maxlength: 240 },
    expiresAt: { type: Date, required: true },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

TeamInvitationSchema.index(
  { teamId: 1, invitedUserId: 1 },
  { partialFilterExpression: { status: "pending" }, unique: true }
);

export const TeamInvitation: Model<ITeamInvitation> =
  mongoose.models.TeamInvitation ||
  mongoose.model<ITeamInvitation>("TeamInvitation", TeamInvitationSchema);

