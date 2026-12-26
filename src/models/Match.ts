import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import {
  FREE_FIRE_MAPS,
  MATCH_STATUSES,
  type FreeFireMap,
  type MatchStatus,
} from "@/lib/constants";

export interface IMatch extends Document {
  _id: Types.ObjectId;
  scrimId: Types.ObjectId;
  matchNumber: number;
  name: string;
  map: FreeFireMap;
  scheduledDate?: Date | null;
  scheduledTime: string;
  status: MatchStatus;
  roomId?: string;
  roomPassword?: string;
  roomInstructions?: string;
  roomReleaseAt?: Date | null;
  roomReleased: boolean;
  roomUpdatedBy?: Types.ObjectId | null;
  roomUpdatedAt?: Date | null;
  resultStatus: "none" | "draft" | "published";
  currentVersion: number;
  publishedAt?: Date | null;
  publishedBy?: Types.ObjectId | null;
  lastEditedAt?: Date | null;
  lastEditedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const MatchSchema = new Schema<IMatch>(
  {
    scrimId: {
      type: Schema.Types.ObjectId,
      ref: "Scrim",
      required: true,
      index: true,
    },
    matchNumber: { type: Number, required: true, min: 1 },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    map: { type: String, enum: FREE_FIRE_MAPS, required: true },
    scheduledDate: { type: Date, default: null },
    scheduledTime: { type: String, default: "" },
    status: {
      type: String,
      enum: MATCH_STATUSES,
      default: "scheduled",
      index: true,
    },
    // Private credentials — NEVER selected by default in any query
    roomId: { type: String, default: "", select: false },
    roomPassword: { type: String, default: "", select: false },
    roomInstructions: { type: String, default: "", select: false, maxlength: 1000 },
    roomReleaseAt: { type: Date, default: null },
    roomReleased: { type: Boolean, default: false },
    roomUpdatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    roomUpdatedAt: { type: Date, default: null },
    resultStatus: {
      type: String,
      enum: ["none", "draft", "published"],
      default: "none",
      index: true,
    },
    currentVersion: { type: Number, default: 0 },
    publishedAt: { type: Date, default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    lastEditedAt: { type: Date, default: null },
    lastEditedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

MatchSchema.index({ scrimId: 1, matchNumber: 1 }, { unique: true });

export const Match: Model<IMatch> =
  mongoose.models.Match || mongoose.model<IMatch>("Match", MatchSchema);

