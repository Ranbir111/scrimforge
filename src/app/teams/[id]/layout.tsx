import type { Metadata } from "next";
import { connectDB } from "@/lib/db";
import { buildMetadata } from "@/lib/seo";
import { isValidObjectId } from "@/lib/security";
import { Team } from "@/models/Team";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return buildMetadata({
      title: "Free Fire Squad Profile",
      description: "View Free Fire squad roster and tournament match history.",
      path: `/teams/${id}`,
      noIndex: true,
    });
  }

  try {
    await connectDB();
    const team = await Team.findById(id)
      .select("name tag description stats status")
      .lean();
    if (!team) {
      return buildMetadata({
        title: "Team Not Found",
        description: "This Free Fire squad could not be found.",
        path: `/teams/${id}`,
        noIndex: true,
      });
    }

    return buildMetadata({
      title: `${team.name} [${team.tag}] — Free Fire Squad`,
      description:
        team.description?.trim() ||
        `${team.name} [${team.tag}] competitive Free Fire scrim & tournament squad — ${team.stats?.booyahs || 0} Booyahs, ${team.stats?.totalKills || 0} kills, ${team.stats?.totalPoints || 0} points.`,
      path: `/teams/${id}`,
      keywords: [team.name, team.tag, "free fire squad", "free fire esports team"],
    });
  } catch {
    return buildMetadata({
      title: "Free Fire Squad Profile",
      description: "View Free Fire squad roster and tournament stats on SCRIMFORGE.",
      path: `/teams/${id}`,
    });
  }
}

export default function TeamDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
