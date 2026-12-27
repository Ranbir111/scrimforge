import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Free Fire Teams & Squads Directory",
  description:
    "Discover registered Free Fire esports teams and 4-player scrim squads competing on SCRIMFORGE.",
  path: "/teams",
  keywords: ["free fire squads", "free fire esports teams", "free fire clan roster"],
});

export default function TeamsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
