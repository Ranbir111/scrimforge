import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/security";
import { Notification } from "@/models/Notification";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    await connectDB();
    const { searchParams } = new URL(request.url);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 30)));
    const unreadOnly = searchParams.get("unread") === "true";

    const filter: Record<string, unknown> = { userId: user._id };
    if (unreadOnly) filter.read = false;

    const [items, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
      Notification.countDocuments({ userId: user._id, read: false }),
    ]);

    return ok({
      notifications: items.map((n) => ({
        id: n._id.toString(),
        type: n.type,
        title: n.title,
        message: n.message,
        link: n.link,
        read: n.read,
        readAt: n.readAt,
        createdAt: n.createdAt,
      })),
      unreadCount,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await parseSafeJson<{ id?: string; markAll?: boolean }>(request);
    await connectDB();

    if (body.markAll) {
      await Notification.updateMany(
        { userId: user._id, read: false },
        { $set: { read: true, readAt: new Date() } }
      );
      return ok({ unreadCount: 0 });
    }

    if (body.id && isValidObjectId(body.id)) {
      await Notification.updateOne(
        { _id: body.id, userId: user._id },
        { $set: { read: true, readAt: new Date() } }
      );
    }

    const unreadCount = await Notification.countDocuments({
      userId: user._id,
      read: false,
    });
    return ok({ unreadCount });
  } catch (error) {
    return handleApiError(error);
  }
}

