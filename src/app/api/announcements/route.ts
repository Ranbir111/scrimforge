import { NextRequest } from "next/server";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getClientIp } from "@/lib/security";
import { announcementSchema } from "@/lib/validation";
import { Announcement } from "@/models/Announcement";
import { User } from "@/models/User";
import { recordAudit } from "@/services/audit";
import { notifyUsers } from "@/services/notifications";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    const isAdmin = user?.role === "admin";
    const { searchParams } = new URL(request.url);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 20)));

    const filter = isAdmin ? {} : { published: true };
    const announcements = await Announcement.find(filter)
      .populate("createdBy", "username fullName")
      .sort({ pinned: -1, publishedAt: -1 })
      .limit(limit)
      .lean();

    return ok({
      announcements: announcements.map((a) => ({
        id: a._id.toString(),
        title: a.title,
        content: a.content,
        category: a.category,
        pinned: a.pinned,
        published: a.published,
        publishedAt: a.publishedAt,
        author: a.createdBy
          ? (a.createdBy as unknown as { fullName: string }).fullName
          : "SCRIMFORGE Staff",
        createdAt: a.createdAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireRole(["admin"]);
    const body = await parseSafeJson(request);
    const data = announcementSchema.parse(body);
    const broadcast = Boolean((body as { broadcast?: boolean }).broadcast);

    await connectDB();
    const created = await Announcement.create({
      ...data,
      createdBy: admin._id,
      publishedAt: new Date(),
    });

    if (broadcast && data.published) {
      const players = await User.find({
        role: { $in: ["player", "captain"] },
        isActive: true,
      })
        .select("_id")
        .lean();

      await notifyUsers(
        players.map((p) => p._id),
        {
          type: "announcement",
          title: `Announcement: ${data.title}`,
          message:
            data.content.length > 160
              ? `${data.content.slice(0, 157)}...`
              : data.content,
          link: "/",
        }
      );
    }

    await recordAudit({
      action: "announcement_created",
      entityType: "announcement",
      entityId: created._id.toString(),
      actor: admin,
      newData: { title: created.title, category: created.category },
      ipAddress: getClientIp(request),
    });

    return ok({ id: created._id.toString() }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

