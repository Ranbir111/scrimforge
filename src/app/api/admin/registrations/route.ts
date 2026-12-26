import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/security";
import { ScrimRegistration } from "@/models/ScrimRegistration";

export async function GET(request: NextRequest) {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "all";
    const scrimId = searchParams.get("scrimId") || "all";

    const filter: Record<string, unknown> = {};
    if (status !== "all") filter.status = status;
    if (scrimId !== "all" && isValidObjectId(scrimId)) filter.scrimId = scrimId;

    const regs = await ScrimRegistration.find(filter)
      .populate("scrimId", "name scrimCode map date maxTeamSlots status")
      .sort({ createdAt: -1 })
      .limit(150)
      .lean();

    return ok({
      registrations: regs.map((r) => {
        const s = r.scrimId as unknown as {
          _id: { toString(): string };
          name: string;
          scrimCode: string;
          map: string;
          date: Date;
          maxTeamSlots: number;
          status: string;
        } | null;

        return {
          id: r._id.toString(),
          teamId: r.teamId.toString(),
          status: r.status,
          rosterSnapshot: r.rosterSnapshot,
          reviewNote: r.reviewNote,
          reviewedAt: r.reviewedAt,
          createdAt: r.createdAt,
          scrim: s
            ? {
                id: s._id.toString(),
                name: s.name,
                scrimCode: s.scrimCode,
                map: s.map,
                date: s.date,
                maxTeamSlots: s.maxTeamSlots,
                status: s.status,
              }
            : null,
        };
      }),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

