import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import {
  PARTICIPATION_STATUSES,
  type ParticipationStatus,
} from "@/lib/constants";

export interface IMatchResult extends Document {
  _id: Types.ObjectId;
  scrimId: Types.ObjectId;
  matchId: Types.ObjectId;
  teamId: Types.ObjectId;
  registrationId?: Types.ObjectId | null;
  status: "draft" | "published";
  participationStatus: ParticipationStatus;
  placement: number | null;
  kills: number;
  placementPoints: number;
  killPoints: number;
  booyahBonus: number;
  survivalBonus: number;
  mvpBonus: number;
  bonusPoints: number;
  deductionPoints: number;
  totalPoints: number;
  isBooyah: boolean;
  mvpIgn: string;
  applySurvivalBonus: boolean;
  applyMvpBonus: boolean;
  customAdjustmentNote: string;
  version: number;
  enteredBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const MatchResultSchema = new Schema<IMatchResult>(
  {
    scrimId: {
      type: Schema.Types.ObjectId,
      ref: "Scrim",
      required: true,
      index: true,
    },
    matchId: {
      type: Schema.Types.ObjectId,
      ref: "Match",
      required: true,
      index: true,
    },
    teamId: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },
    registrationId: {
      type: Schema.Types.ObjectId,
      ref: "ScrimRegistration",
      default: null,
    },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
      index: true,
    },
    participationStatus: {
      type: String,
      enum: PARTICIPATION_STATUSES,
      default: "played",
    },
    placement: { type: Number, default: null, min: 1 },
    kills: { type: Number, default: 0, min: 0 },
    placementPoints: { type: Number, default: 0 },
    killPoints: { type: Number, default: 0 },
    booyahBonus: { type: Number, default: 0 },
    survivalBonus: { type: Number, default: 0 },
    mvpBonus: { type: Number, default: 0 },
    bonusPoints: { type: Number, default: 0 },
    deductionPoints: { type: Number, default: 0 },
    totalPoints: { type: Number, default: 0 },
    isBooyah: { type: Boolean, default: false },
    mvpIgn: { type: String, default: "", maxlength: 40 },
    applySurvivalBonus: { type: Boolean, default: false },
    applyMvpBonus: { type: Boolean, default: false },
    customAdjustmentNote: { type: String, default: "", maxlength: 200 },
    version: { type: Number, default: 1 },
    enteredBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// Unique team result per match and status (allows keeping separate draft while published exists!)
MatchResultSchema.index({ matchId: 1, teamId: 1, status: 1 }, { unique: true });

export const MatchResult: Model<IMatchResult> =
  mongoose.models.MatchResult ||
  mongoose.model<IMatchResult>("MatchResult", MatchResultSchema);

