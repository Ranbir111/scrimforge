import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { MAX_MAIN_PLAYERS } from "@/lib/constants";
import { withTransaction } from "@/lib/db";
import { getClientIp, isValidObjectId } from "@/lib/security";
import { Scrim } from "@/models/Scrim";
import { ScrimRegistration } from "@/models/ScrimRegistration";
import { Team } from "@/models/Team";
import { User } from "@/models/User";
import { recordAudit } from "@/services/audit";
import { createNotification, notifyTeamMembers, notifyUsers } from "@/services/notifications";
import { getScrimStartDateTime, syncScrimLifecycle } from "@/services/scrim-lifecycle";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid scrim ID.", 400);

    const ip = getClientIp(request);

    const registration = await withTransaction(async (session) => {
      const scrimQuery = Scrim.findById(id);
      if (session) scrimQuery.session(session);
      const scrim = await scrimQuery;
      if (!scrim) {
        throw Object.assign(new Error("Scrim not found."), { status: 404 });
      }

      const lifecycle = await syncScrimLifecycle(scrim, session);
      scrim.status = lifecycle.status;
      scrim.cancellationReason = lifecycle.cancellationReason;

      if (scrim.status === "cancelled") {
        throw Object.assign(
          new Error(
            scrim.cancellationReason ||
              "This scrim has been cancelled and is no longer accepting registrations."
          ),
          { status: 400 }
        );
      }

      const startAt = getScrimStartDateTime(scrim.date, scrim.matchStartTime);
      if (new Date() >= startAt || scrim.status === "ongoing" || scrim.status === "completed") {
        throw Object.assign(
          new Error(
            "This scrim has already begun. No registrations are allowed after the start time."
          ),
          { status: 400 }
        );
      }

      if (scrim.status !== "registration_open") {
        throw Object.assign(
          new Error("Registration is not currently open for this scrim."),
          { status: 400 }
        );
      }

      if (new Date() > new Date(scrim.registrationDeadline)) {
        throw Object.assign(
          new Error("The registration deadline for this scrim has passed."),
          { status: 400 }
        );
      }

      // Retrieve user's active team and verify captaincy server-side
      if (!user.activeTeamId) {
        throw Object.assign(
          new Error("You must create a team and be its captain to register for scrims."),
          { status: 400 }
        );
      }

      const teamQuery = Team.findOne({ _id: user.activeTeamId, status: "active" });
      if (session) teamQuery.session(session);
      const team = await teamQuery;
      if (!team) {
        throw Object.assign(new Error("Active team not found."), { status: 404 });
      }

      if (team.captainId.toString() !== user._id.toString()) {
        throw Object.assign(
          new Error(
            "Only the designated team captain can submit a team registration."
          ),
          { status: 403 }
        );
      }

      // Enforce 4 main players including captain
      const mainIds = Array.from(new Set(team.mainPlayers.map((m) => m.toString())));
      if (!mainIds.includes(team.captainId.toString())) {
        throw Object.assign(
          new Error("Team captain must be part of the main squad."),
          { status: 400 }
        );
      }
      if (mainIds.length !== MAX_MAIN_PLAYERS) {
        throw Object.assign(
          new Error(
            `Your team must have all ${MAX_MAIN_PLAYERS} main player slots filled (currently ${mainIds.length}/${MAX_MAIN_PLAYERS}) before registering.`
          ),
          { status: 400 }
        );
      }

      // Check duplicate team registration
      const dupQuery = ScrimRegistration.findOne({
        scrimId: scrim._id,
        teamId: team._id,
      });
      if (session) dupQuery.session(session);
      const existingReg = await dupQuery;
      if (existingReg) {
        throw Object.assign(
          new Error(
            `Your team has already registered for this scrim (status: ${existingReg.status}).`
          ),
          { status: 409 }
        );
      }

      // Check slot capacity
      const approvedCountQuery = ScrimRegistration.countDocuments({
        scrimId: scrim._id,
        status: "approved",
      });
      if (session) approvedCountQuery.session(session);
      const approvedCount = await approvedCountQuery;

      if (approvedCount >= scrim.maxTeamSlots) {
        throw Object.assign(
          new Error("All team slots for this scrim are full."),
          { status: 409 }
        );
      }

      // Validate all 4 main players + substitutes and capture immutable roster snapshot
      const subIds = Array.from(new Set(team.substitutes.map((s) => s.toString())));
      const allIds = Array.from(new Set([...mainIds, ...subIds]));

      const playersQuery = User.find({
        _id: { $in: allIds },
        isActive: true,
      }).select("username fullName freeFireIgn freeFireUid activeTeamId");
      if (session) playersQuery.session(session);
      const playerDocs = await playersQuery.lean();

      const playerMap = new Map(playerDocs.map((p) => [p._id.toString(), p]));
      const seenUids = new Set<string>();
      const mainSnapshots = [];

      for (const pid of mainIds) {
        const p = playerMap.get(pid);
        if (!p) {
          throw Object.assign(
            new Error("One of your main squad members is inactive or invalid."),
            { status: 400 }
          );
        }
        if (p.activeTeamId?.toString() !== team._id.toString()) {
          throw Object.assign(
            new Error(
              `Player @${p.username} is no longer actively assigned to this team.`
            ),
            { status: 400 }
          );
        }
        if (seenUids.has(p.freeFireUid)) {
          throw Object.assign(
            new Error("Duplicate Free Fire UID detected inside squad roster."),
            { status: 400 }
          );
        }
        seenUids.add(p.freeFireUid);

        mainSnapshots.push({
          userId: p._id,
          username: p.username,
          fullName: p.fullName,
          freeFireIgn: p.freeFireIgn,
          freeFireUid: p.freeFireUid,
          role:
            p._id.toString() === team.captainId.toString()
              ? ("captain" as const)
              : ("main" as const),
        });
      }

      const subSnapshots = subIds
        .map((pid) => playerMap.get(pid))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map((p) => ({
          userId: p._id,
          username: p.username,
          fullName: p.fullName,
          freeFireIgn: p.freeFireIgn,
          freeFireUid: p.freeFireUid,
          role: "substitute" as const,
        }));

      const captainSnapshot = mainSnapshots.find((p) => p.role === "captain")!;
      const autoApprove = !scrim.requireApproval;
      const status = autoApprove ? "approved" : "pending";

      const [reg] = await ScrimRegistration.create(
        [
          {
            scrimId: scrim._id,
            teamId: team._id,
            registeredBy: user._id,
            status,
            rosterSnapshot: {
              teamName: team.name,
              teamTag: team.tag,
              teamCode: team.teamCode,
              teamLogo: team.logo || "",
              captain: captainSnapshot,
              mainPlayers: mainSnapshots,
              substitutes: subSnapshots,
              capturedAt: new Date(),
            },
            ...(autoApprove
              ? { reviewedAt: new Date(), reviewNote: "Auto-approved" }
              : {}),
          },
        ],
        session ? { session } : undefined
      );

      // Notify team members
      await notifyTeamMembers(
        [team._id],
        {
          type: autoApprove ? "registration_approved" : "scrim_registration",
          title: autoApprove
            ? `Confirmed: ${scrim.name}`
            : `Registration Submitted: ${scrim.name}`,
          message: autoApprove
            ? `${team.name} [${team.tag}] is automatically approved for ${scrim.name}.`
            : `${team.name} [${team.tag}] has been registered for ${scrim.name} and is awaiting admin approval.`,
          link: `/scrims/${scrim._id}`,
        },
        session
      );

      // Notify admins when approval is required
      if (!autoApprove) {
        const adminsQuery = User.find({ role: "admin", isActive: true }).select("_id");
        if (session) adminsQuery.session(session);
        const admins = await adminsQuery.lean();
        await notifyUsers(
          admins.map((a) => a._id),
          {
            type: "scrim_registration",
            title: `New Team Registration: ${team.tag}`,
            message: `${team.name} registered for ${scrim.name} and awaits your review.`,
            link: "/admin/registrations",
          },
          session
        );
      }

      await recordAudit(
        {
          action: "scrim_registered",
          entityType: "registration",
          entityId: reg._id.toString(),
          scrimId: scrim._id,
          actor: user,
          newData: {
            teamId: team._id.toString(),
            teamName: team.name,
            status,
          },
          ipAddress: ip,
        },
        session
      );

      return reg;
    });

    return ok(
      {
        registration: {
          id: registration._id.toString(),
          status: registration.status,
          rosterSnapshot: registration.rosterSnapshot,
        },
      },
      201
    );
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof (error as { status: unknown }).status === "number"
    ) {
      return fail(
        error instanceof Error ? error.message : "Registration failed",
        (error as { status: number }).status
      );
    }
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid scrim ID.", 400);

    const body = await parseSafeJson<{ reason?: string }>(request).catch(
      () => ({ reason: "" })
    );

    const reg = await ScrimRegistration.findOne({
      scrimId: id,
      registeredBy: user._id,
      status: { $in: ["pending", "approved"] },
    });

    if (!reg) {
      return fail("No active registration found for your team in this scrim.", 404);
    }

    const scrim = await Scrim.findById(id);
    if (!scrim) return fail("Scrim not found.", 404);

    if (scrim.status === "ongoing" || scrim.status === "completed") {
      return fail(
        "Registrations cannot be cancelled once a scrim is ongoing or completed.",
        400
      );
    }

    reg.status = "cancelled";
    reg.cancelledAt = new Date();
    reg.cancellationReason = body.reason?.trim() || "Cancelled by team captain";
    await reg.save();

    await createNotification({
      userId: user._id,
      type: "scrim_registration",
      title: `Registration Cancelled: ${scrim.name}`,
      message: `Your team's registration for ${scrim.name} has been cancelled.`,
      link: `/scrims/${scrim._id}`,
    });

    return ok({ cancelled: true });
  } catch (error) {
    return handleApiError(error);
  }
}

