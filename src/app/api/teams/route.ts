import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB, withTransaction } from "@/lib/db";
import { escapeRegex, getClientIp } from "@/lib/security";
import { generateCode } from "@/lib/utils";
import { createTeamSchema } from "@/lib/validation";
import { Team } from "@/models/Team";
import { TeamMembership } from "@/models/TeamMembership";
import { User } from "@/models/User";
import { recordAudit } from "@/services/audit";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status") || "active";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 12)));
    const sort = searchParams.get("sort") || "points";

    const filter: Record<string, unknown> = {};
    if (status !== "all") filter.status = status;
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: rx }, { tag: rx }, { teamCode: rx }];
    }

    const sortObj: Record<string, 1 | -1> =
      sort === "newest"
        ? { createdAt: -1 }
        : sort === "kills"
        ? { "stats.totalKills": -1, "stats.totalPoints": -1 }
        : sort === "booyahs"
        ? { "stats.booyahs": -1, "stats.totalPoints": -1 }
        : { "stats.totalPoints": -1, "stats.booyahs": -1, createdAt: 1 };

    const [teams, total] = await Promise.all([
      Team.find(filter)
        .populate("captainId", "username freeFireIgn profileImage")
        .sort(sortObj)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Team.countDocuments(filter),
    ]);

    return ok({
      teams: teams.map((t) => ({
        id: t._id.toString(),
        teamCode: t.teamCode,
        name: t.name,
        tag: t.tag,
        logo: t.logo,
        description: t.description,
        status: t.status,
        mainCount: t.mainPlayers?.length || 0,
        subCount: t.substitutes?.length || 0,
        eligible: (t.mainPlayers?.length || 0) === 4,
        captain: t.captainId
          ? {
              username: (t.captainId as unknown as { username: string }).username,
              freeFireIgn: (t.captainId as unknown as { freeFireIgn: string }).freeFireIgn,
            }
          : null,
        stats: t.stats,
        createdAt: t.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await parseSafeJson(request);
    const data = createTeamSchema.parse(body);

    const ip = getClientIp(request);

    const createdTeam = await withTransaction(async (session) => {
      const freshUserQuery = User.findById(user._id);
      if (session) freshUserQuery.session(session);
      const freshUser = await freshUserQuery;
      if (!freshUser) {
        throw new Error("User not found");
      }

      if (freshUser.activeTeamId) {
        const activeTeamQuery = Team.findOne({
          _id: freshUser.activeTeamId,
          status: "active",
        });
        if (session) activeTeamQuery.session(session);
        const existingActive = await activeTeamQuery;
        if (existingActive) {
          throw Object.assign(
            new Error(
              "You already belong to an active team. Leave or disband it before creating a new one."
            ),
            { status: 400 }
          );
        }
      }

      const nameLower = data.name.toLowerCase();
      const tagLower = data.tag.toLowerCase();
      const dupQuery = Team.findOne({
        $or: [{ nameLower }, { tagLower }],
        status: "active",
      });
      if (session) dupQuery.session(session);
      const dup = await dupQuery;
      if (dup) {
        if (dup.nameLower === nameLower) {
          throw Object.assign(new Error("Team name is already taken."), {
            status: 409,
          });
        }
        throw Object.assign(new Error("Team tag is already taken."), {
          status: 409,
        });
      }

      let teamCode = generateCode("TM", 6);
      for (let i = 0; i < 5; i++) {
        const codeQuery = Team.exists({ teamCode });
        if (session) codeQuery.session(session);
        const exists = await codeQuery;
        if (!exists) break;
        teamCode = generateCode("TM", 6);
      }

      const [team] = await Team.create(
        [
          {
            teamCode,
            name: data.name,
            nameLower,
            tag: data.tag.toUpperCase(),
            tagLower,
            logo: data.logo || "",
            description: data.description || "",
            captainId: freshUser._id,
            mainPlayers: [freshUser._id],
            substitutes: [],
            status: "active",
          },
        ],
        session ? { session } : undefined
      );

      await TeamMembership.create(
        [
          {
            teamId: team._id,
            userId: freshUser._id,
            role: "captain",
            status: "active",
            joinedAt: new Date(),
          },
        ],
        session ? { session } : undefined
      );

      freshUser.activeTeamId = team._id;
      if (freshUser.role === "player") {
        freshUser.role = "captain";
      }
      await freshUser.save(session ? { session } : undefined);

      await recordAudit(
        {
          action: "team_created",
          entityType: "team",
          entityId: team._id.toString(),
          actor: freshUser,
          newData: { name: team.name, tag: team.tag, teamCode: team.teamCode },
          ipAddress: ip,
        },
        session
      );

      return team;
    });

    return ok(
      {
        team: {
          id: createdTeam._id.toString(),
          teamCode: createdTeam.teamCode,
          name: createdTeam.name,
          tag: createdTeam.tag,
          logo: createdTeam.logo,
          description: createdTeam.description,
          captainId: createdTeam.captainId.toString(),
          mainCount: createdTeam.mainPlayers.length,
          eligible: false,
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
        error instanceof Error ? error.message : "Request failed",
        (error as { status: number }).status
      );
    }
    return handleApiError(error);
  }
}

