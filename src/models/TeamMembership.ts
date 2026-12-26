import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import { TEAM_MEMBER_ROLES, type TeamMemberRole } from "@/lib/constants";

export interface ITeamMembership extends Document {
  _id: Types.ObjectId;
  teamId: Types.ObjectId;
  userId: Types.ObjectId;
  role: TeamMemberRole;
  status: "active" | "left" | "removed" | "disbanded";
  joinedAt: Date;
  leftAt?: Date | null;
  removedBy?: Types.ObjectId | null;
  reason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TeamMembershipSchema = new Schema<ITeamMembership>(
  {
    teamId: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: { type: String, enum: TEAM_MEMBER_ROLES, required: true },
    status: {
      type: String,
      enum: ["active", "left", "removed", "disbanded"],
      default: "active",
      index: true,
    },
    joinedAt: { type: Date, default: Date.now },
    leftAt: { type: Date, default: null },
    removedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reason: { type: String, default: "", maxlength: 240 },
  },
  { timestamps: true }
);

TeamMembershipSchema.index({ teamId: 1, userId: 1, status: 1 });

export const TeamMembership: Model<ITeamMembership> =
  mongoose.models.TeamMembership ||
  mongoose.model<ITeamMembership>("TeamMembership", TeamMembershipSchema);

