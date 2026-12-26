import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import { SCORING_MODES, TIE_BREAKERS, type ScoringMode, type TieBreaker } from "@/lib/constants";

export interface IScoringConfiguration extends Document {
  _id: Types.ObjectId;
  name: string;
  mode: ScoringMode;
  isGlobalDefault: boolean;
  placementPoints: Array<{ rank: number; points: number }>;
  killPointValue: number;
  booyahBonus: number;
  survivalBonus: number;
  mvpBonus: number;
  customBonuses: Array<{
    label: string;
    points: number;
    type: "bonus" | "deduction";
  }>;
  tieBreakers: TieBreaker[];
  rankedPositionsCount: number;
  unrankedPoints: number;
  description: string;
  createdBy?: Types.ObjectId | null;
  updatedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

export const PlacementPointSchema = new Schema(
  {
    rank: { type: Number, required: true, min: 1 },
    points: { type: Number, required: true },
  },
  { _id: false }
);

export const CustomBonusSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 50 },
    points: { type: Number, required: true, min: 0 },
    type: { type: String, enum: ["bonus", "deduction"], default: "bonus" },
  },
  { _id: false }
);

const ScoringConfigurationSchema = new Schema<IScoringConfiguration>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    mode: { type: String, enum: SCORING_MODES, required: true, index: true },
    isGlobalDefault: { type: Boolean, default: false, index: true },
    placementPoints: { type: [PlacementPointSchema], required: true },
    killPointValue: { type: Number, required: true, min: 0, default: 1 },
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
    description: { type: String, default: "", maxlength: 300 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export const ScoringConfiguration: Model<IScoringConfiguration> =
  mongoose.models.ScoringConfiguration ||
  mongoose.model<IScoringConfiguration>(
    "ScoringConfiguration",
    ScoringConfigurationSchema
  );

