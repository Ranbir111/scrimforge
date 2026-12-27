import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Register for Free Fire Scrims & Tournaments",
  description:
    "Create your SCRIMFORGE player account with your Free Fire IGN and UID to join squads and compete in Free Fire scrims and tournaments.",
  path: "/register",
});

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
