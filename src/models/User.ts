import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import { USER_ROLES, type UserRole } from "@/lib/constants";

export interface IUser extends Document {
  _id: Types.ObjectId;
  fullName: string;
  username: string;
  usernameLower: string;
  email: string;
  emailLower: string;
  passwordHash: string;
  phone: string;
  freeFireIgn: string;
  freeFireUid: string;
  profileImage: string;
  bio: string;
  role: UserRole;
  activeTeamId: Types.ObjectId | null;
  emailVerified: boolean;
  emailVerifyTokenHash?: string | null;
  emailVerifyExpires?: Date | null;
  passwordResetTokenHash?: string | null;
  passwordResetExpires?: Date | null;
  tokenVersion: number;
  isActive: boolean;
  lastLoginAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    username: { type: String, required: true, trim: true, maxlength: 24 },
    usernameLower: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    email: { type: String, required: true, trim: true, maxlength: 120 },
    emailLower: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    freeFireIgn: { type: String, required: true, trim: true, maxlength: 32 },
    freeFireUid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 20,
    },
    profileImage: { type: String, default: "" },
    bio: { type: String, default: "", maxlength: 300 },
    role: { type: String, enum: USER_ROLES, default: "player", index: true },
    activeTeamId: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      default: null,
      index: true,
    },
    emailVerified: { type: Boolean, default: false },
    emailVerifyTokenHash: { type: String, default: null, select: false },
    emailVerifyExpires: { type: Date, default: null, select: false },
    passwordResetTokenHash: { type: String, default: null, select: false },
    passwordResetExpires: { type: Date, default: null, select: false },
    tokenVersion: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

UserSchema.index({ freeFireIgn: 1 });

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

