import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { escapeRegex } from "@/lib/security";
import { User } from "@/models/User";

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    if (q.length < 2) return ok({ players: [] });

    await connectDB();
    const rx = new RegExp(escapeRegex(q), "i");
    const users = await User.find({
      isActive: true,
      role: { $ne: "admin" },
      $or: [{ username: rx }, { freeFireUid: rx }, { freeFireIgn: rx }],
    })
      .select("username fullName freeFireIgn freeFireUid profileImage activeTeamId")
      .limit(10)
      .lean();

    return ok({
      players: users.map((u) => ({
        id: u._id.toString(),
        username: u.username,
        fullName: u.fullName,
        freeFireIgn: u.freeFireIgn,
        freeFireUid: u.freeFireUid,
        profileImage: u.profileImage || "",
        hasTeam: Boolean(u.activeTeamId),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

