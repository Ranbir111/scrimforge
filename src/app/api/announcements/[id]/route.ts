import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/security";
import { announcementSchema } from "@/lib/validation";
import { Announcement } from "@/models/Announcement";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid ID.", 400);

    const body = await parseSafeJson(request);
    const data = announcementSchema.partial().parse(body);

    await connectDB();
    const updated = await Announcement.findByIdAndUpdate(id, data, { new: true });
    if (!updated) return fail("Announcement not found.", 404);
    return ok({ id: updated._id.toString() });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid ID.", 400);

    await connectDB();
    await Announcement.deleteOne({ _id: id });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

