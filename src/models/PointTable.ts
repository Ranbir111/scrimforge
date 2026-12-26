import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import { SCORING_MODES, type ScoringMode } from "@/lib/constants";
import type { StandingEntry } from "@/lib/scoring";

export interface IPointTable extends Document {
  _id: Types.ObjectId;
  scrimId: Types.ObjectId;
  scope: "match" | "overall";
  matchId: Types.ObjectId | null;
  version: number;
  status: "published" | "superseded";
  isCurrent: boolean;
  scoringMode: ScoringMode;
  scoringSnapshot: unknown;
  standings: StandingEntry[];
  publishedAt: Date;
  publishedBy: Types.ObjectId;
  correctionReason: string;
  createdAt: Date;
  updatedAt: Date;
}

const StandingRowSchema = new Schema<StandingEntry>(
  {
    rank: { type: Number, required: true },
    teamId: { type: String, required: true },
    teamName: { type: String, required: true },
    teamTag: { type: String, required: true },
    teamLogo: { type: String, default: "" },
    teamCode: { type: String, default: "" },
    matches: { type: Number, default: 0 },
    booyahs: { type: Number, default: 0 },
    kills: { type: Number, default: 0 },
    placementPoints: { type: Number, default: 0 },
    killPoints: { type: Number, default: 0 },
    bonusPoints: { type: Number, default: 0 },
    deductionPoints: { type: Number, default: 0 },
    totalPoints: { type: Number, default: 0 },
    bestPlacement: { type: Number, default: null },
    placement: { type: Number, default: null },
    participationStatus: { type: String },
  },
  { _id: false }
);

const PointTableSchema = new Schema<IPointTable>(
  {
    scrimId: {
      type: Schema.Types.ObjectId,
      ref: "Scrim",
      required: true,
      index: true,
    },
    scope: {
      type: String,
      enum: ["match", "overall"],
      required: true,
      index: true,
    },
    matchId: {
      type: Schema.Types.ObjectId,
      ref: "Match",
      default: null,
      index: true,
    },
    version: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["published", "superseded"],
      default: "published",
    },
    isCurrent: { type: Boolean, default: true, index: true },
    scoringMode: { type: String, enum: SCORING_MODES, required: true },
    scoringSnapshot: { type: Schema.Types.Mixed, required: true },
    standings: { type: [StandingRowSchema], default: [] },
    publishedAt: { type: Date, default: Date.now },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    correctionReason: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true }
);

PointTableSchema.index({ scrimId: 1, scope: 1, matchId: 1, isCurrent: 1 });
PointTableSchema.index({ scrimId: 1, scope: 1, matchId: 1, version: -1 });

export const PointTable: Model<IPointTable> =
  mongoose.models.PointTable ||
  mongoose.model<IPointTable>("PointTable", PointTableSchema);

