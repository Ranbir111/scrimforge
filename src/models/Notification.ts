import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface INotification extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  type:
    | "welcome"
    | "team_invite"
    | "invite_accepted"
    | "invite_rejected"
    | "team_update"
    | "scrim_registration"
    | "registration_approved"
    | "registration_rejected"
    | "schedule_update"
    | "room_ready"
    | "results_published"
    | "results_updated"
    | "announcement";
  title: string;
  message: string;
  link: string;
  metadata?: Record<string, unknown>;
  read: boolean;
  readAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "welcome",
        "team_invite",
        "invite_accepted",
        "invite_rejected",
        "team_update",
        "scrim_registration",
        "registration_approved",
        "registration_rejected",
        "schedule_update",
        "room_ready",
        "results_published",
        "results_updated",
        "announcement",
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    link: { type: String, default: "" },
    metadata: { type: Schema.Types.Mixed, default: {} },
    read: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);

