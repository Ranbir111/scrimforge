import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/security";
import { ScrimRegistration } from "@/models/ScrimRegistration";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid scrim ID.", 400);

    await connectDB();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "all";

    const filter: Record<string, unknown> = { scrimId: id };
    if (status !== "all") filter.status = status;

    const regs = await ScrimRegistration.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return ok({
      registrations: regs.map((r) => ({
        id: r._id.toString(),
        scrimId: r.scrimId.toString(),
        teamId: r.teamId.toString(),
        status: r.status,
        rosterSnapshot: r.rosterSnapshot,
        reviewNote: r.reviewNote,
        reviewedAt: r.reviewedAt,
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

