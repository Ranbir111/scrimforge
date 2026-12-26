import type mongoose from "mongoose";
import { Notification, type INotification } from "@/models/Notification";
import { Team } from "@/models/Team";

interface CreateNotificationInput {
  userId: string | mongoose.Types.ObjectId;
  type: INotification["type"];
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, unknown>;
}

export async function createNotification(
  input: CreateNotificationInput,
  session?: mongoose.ClientSession | null
) {
  const docs = [
    {
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link || "",
      metadata: input.metadata || {},
      read: false,
    },
  ];
  await Notification.create(docs, session ? { session } : undefined);
}

export async function notifyUsers(
  userIds: Array<string | mongoose.Types.ObjectId>,
  payload: Omit<CreateNotificationInput, "userId">,
  session?: mongoose.ClientSession | null
) {
  const uniqueIds = Array.from(new Set(userIds.map((id) => id.toString())));
  if (uniqueIds.length === 0) return;

  const docs = uniqueIds.map((userId) => ({
    userId,
    type: payload.type,
    title: payload.title,
    message: payload.message,
    link: payload.link || "",
    metadata: payload.metadata || {},
    read: false,
  }));
  await Notification.insertMany(docs, session ? { session } : {});
}

export async function notifyTeamMembers(
  teamIds: Array<string | mongoose.Types.ObjectId>,
  payload: Omit<CreateNotificationInput, "userId">,
  session?: mongoose.ClientSession | null
) {
  if (teamIds.length === 0) return;
  const query = Team.find({ _id: { $in: teamIds } }).select(
    "captainId mainPlayers substitutes"
  );
  if (session) query.session(session);
  const teams = await query.lean();

  const userIdSet = new Set<string>();
  for (const team of teams) {
    userIdSet.add(team.captainId.toString());
    for (const p of team.mainPlayers || []) userIdSet.add(p.toString());
    for (const s of team.substitutes || []) userIdSet.add(s.toString());
  }
  await notifyUsers(Array.from(userIdSet), payload, session);
}

