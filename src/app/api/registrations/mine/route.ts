import { requireAuth } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { ScrimRegistration } from "@/models/ScrimRegistration";

export async function GET() {
  try {
    const user = await requireAuth();
    await connectDB();

    if (!user.activeTeamId) {
      return ok({ registrations: [] });
    }

    const regs = await ScrimRegistration.find({
      teamId: user.activeTeamId,
    })
      .populate(
        "scrimId",
        "name scrimCode map date matchStartTime registrationDeadline status scoringMode prizePool maxTeamSlots numberOfMatches"
      )
      .sort({ createdAt: -1 })
      .lean();

    return ok({
      registrations: regs.map((r) => {
        const s = r.scrimId as unknown as {
          _id: { toString(): string };
          name: string;
          scrimCode: string;
          map: string;
          date: Date;
          matchStartTime: string;
          registrationDeadline: Date;
          status: string;
          scoringMode: string;
          prizePool: number;
          maxTeamSlots: number;
          numberOfMatches: number;
        } | null;

        return {
          id: r._id.toString(),
          status: r.status,
          reviewNote: r.reviewNote,
          reviewedAt: r.reviewedAt,
          rosterSnapshot: r.rosterSnapshot,
          createdAt: r.createdAt,
          scrim: s
            ? {
                id: s._id.toString(),
                name: s.name,
                scrimCode: s.scrimCode,
                map: s.map,
                date: s.date,
                matchStartTime: s.matchStartTime,
                registrationDeadline: s.registrationDeadline,
                status: s.status,
                scoringMode: s.scoringMode,
                prizePool: s.prizePool,
                maxTeamSlots: s.maxTeamSlots,
                numberOfMatches: s.numberOfMatches,
              }
            : null,
        };
      }),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

