import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Free Fire Team Rankings & Leaderboard",
  description:
    "Explore global Free Fire scrim and tournament team rankings. Compare Booyahs, total kills, and verified tournament points across active squads.",
  path: "/rankings",
  keywords: [
    "free fire team rankings",
    "free fire esports leaderboard",
    "top free fire squads",
  ],
});

export default function RankingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
