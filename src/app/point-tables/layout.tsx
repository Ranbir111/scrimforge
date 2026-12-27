import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Free Fire Point Tables & Tournament Standings",
  description:
    "View official published Free Fire scrim point tables and Free Fire tournament leaderboards. Filter by scrim or match and export standings to PDF or CSV.",
  path: "/point-tables",
  keywords: [
    "free fire point table",
    "free fire tournament standings",
    "free fire scrim results",
  ],
});

export default function PointTablesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
