import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Free Fire Scrims & Open Free Fire Tournaments",
  description:
    "Browse open Free Fire scrims and upcoming Free Fire tournaments. Filter by map (Bermuda, Purgatory, Kalahari, Alpine, NeXTerra), scoring mode, and register your 4-player squad.",
  path: "/scrims",
  keywords: [
    "free fire scrim registration",
    "free fire tournament lobby",
    "bermuda free fire scrim",
    "free fire custom room scrim",
  ],
});

export default function ScrimsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
