import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ITeamStats {
  matchesPlayed: number;
  scrimsPlayed: number;
  scrimsWon: number;
  booyahs: number;
  totalKills: number;
  totalPoints: number;
}

export interface ITeam extends Document {
  _id: Types.ObjectId;
  teamCode: string;
  name: string;
  nameLower: string;
  tag: string;
  tagLower: string;
  logo: string;
  description: string;
  captainId: Types.ObjectId;
  mainPlayers: Types.ObjectId[];
  substitutes: Types.ObjectId[];
  status: "active" | "disbanded";
  stats: ITeamStats;
  createdAt: Date;
  updatedAt: Date;
}

const TeamSchema = new Schema<ITeam>(
  {
    teamCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    nameLower: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    tag: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 6,
    },
    tagLower: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    logo: { type: String, default: "" },
    description: { type: String, default: "", maxlength: 400 },
    captainId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    mainPlayers: [
      { type: Schema.Types.ObjectId, ref: "User", required: true },
    ],
    substitutes: [{ type: Schema.Types.ObjectId, ref: "User" }],
    status: {
      type: String,
      enum: ["active", "disbanded"],
      default: "active",
      index: true,
    },
    stats: {
      matchesPlayed: { type: Number, default: 0 },
      scrimsPlayed: { type: Number, default: 0 },
      scrimsWon: { type: Number, default: 0 },
      booyahs: { type: Number, default: 0 },
      totalKills: { type: Number, default: 0 },
      totalPoints: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

TeamSchema.index({ "stats.totalPoints": -1, "stats.booyahs": -1 });

export const Team: Model<ITeam> =
  mongoose.models.Team || mongoose.model<ITeam>("Team", TeamSchema);

