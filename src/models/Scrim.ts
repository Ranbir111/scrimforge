import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import {
  FREE_FIRE_MAPS,
  SCRIM_STATUSES,
  SCORING_MODES,
  TIE_BREAKERS,
  type FreeFireMap,
  type ScrimStatus,
  type ScoringMode,
} from "@/lib/constants";
import type { ScoringConfigSnapshot } from "@/lib/scoring";
import { CustomBonusSchema, PlacementPointSchema } from "./ScoringConfiguration";

export interface IScrim extends Document {
  _id: Types.ObjectId;
  scrimCode: string;
  name: string;
  description: string;
  game: string;
  mode: string;
  map: FreeFireMap;
  date: Date;
  registrationDeadline: Date;
  matchStartTime: string;
  numberOfMatches: number;
  minTeamSlots: number;
  maxTeamSlots: number;
  entryFee: number;
  prizePool: number;
  rules: string;
  status: ScrimStatus;
  startMode: "auto" | "manual";
  cancellationReason: string;
  cancelledAt?: Date | null;
  requireApproval: boolean;
  scoringMode: ScoringMode;
  scoringConfigSnapshot: ScoringConfigSnapshot;
  featured: boolean;
  bannerImage: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ScoringSnapshotSchema = new Schema<ScoringConfigSnapshot>(
  {
    name: { type: String, required: true },
    mode: { type: String, enum: SCORING_MODES, required: true },
    placementPoints: { type: [PlacementPointSchema], required: true },
    killPointValue: { type: Number, required: true, min: 0 },
    booyahBonus: { type: Number, default: 0, min: 0 },
    survivalBonus: { type: Number, default: 0, min: 0 },
    mvpBonus: { type: Number, default: 0, min: 0 },
    customBonuses: { type: [CustomBonusSchema], default: [] },
    tieBreakers: {
      type: [{ type: String, enum: TIE_BREAKERS }],
      default: [
        "totalPoints",
        "booyahs",
        "kills",
        "placementPoints",
        "bestPlacement",
      ],
    },
    rankedPositionsCount: { type: Number, default: 12, min: 1 },
    unrankedPoints: { type: Number, default: 0 },
  },
  { _id: false }
);

const ScrimSchema = new Schema<IScrim>(
  {
    scrimCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    game: { type: String, default: "Free Fire", immutable: true },
    mode: { type: String, default: "Battle Royale" },
    map: { type: String, enum: FREE_FIRE_MAPS, required: true },
    date: { type: Date, required: true, index: true },
    registrationDeadline: { type: Date, required: true },
    matchStartTime: { type: String, required: true, trim: true },
    numberOfMatches: { type: Number, required: true, min: 1, max: 20 },
    minTeamSlots: { type: Number, default: 2, min: 2, max: 48 },
    maxTeamSlots: { type: Number, required: true, min: 2, max: 48 },
    entryFee: { type: Number, default: 0, min: 0 },
    prizePool: { type: Number, default: 0, min: 0 },
    rules: { type: String, required: true, trim: true, maxlength: 5000 },
    status: {
      type: String,
      enum: SCRIM_STATUSES,
      default: "draft",
      index: true,
    },
    startMode: {
      type: String,
      enum: ["auto", "manual"],
      default: "auto",
    },
    cancellationReason: { type: String, default: "", maxlength: 500 },
    cancelledAt: { type: Date, default: null },
    requireApproval: { type: Boolean, default: true },
    scoringMode: { type: String, enum: SCORING_MODES, default: "standard" },
    scoringConfigSnapshot: { type: ScoringSnapshotSchema, required: true },
    featured: { type: Boolean, default: false, index: true },
    bannerImage: { type: String, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

ScrimSchema.index({ status: 1, date: 1 });

export const Scrim: Model<IScrim> =
  mongoose.models.Scrim || mongoose.model<IScrim>("Scrim", ScrimSchema);

