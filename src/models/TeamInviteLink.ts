import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ITeamInviteLink extends Document {
  _id: Types.ObjectId;
  teamId: Types.ObjectId;
  createdBy: Types.ObjectId;
  token: string;
  role: "main" | "substitute";
  maxUses: number;
  usesCount: number;
  isActive: boolean;
  expiresAt: Date;
  usedBy: Array<{
    userId: Types.ObjectId;
    joinedAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const TeamInviteLinkSchema = new Schema<ITeamInviteLink>(
  {
    teamId: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["main", "substitute"],
      default: "main",
    },
    maxUses: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
      default: 3,
    },
    usesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    usedBy: [
      {
        _id: false,
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const TeamInviteLink: Model<ITeamInviteLink> =
  mongoose.models.TeamInviteLink ||
  mongoose.model<ITeamInviteLink>("TeamInviteLink", TeamInviteLinkSchema);
