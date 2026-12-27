import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Contact Free Fire Tournament Support",
  description:
    "Contact SCRIMFORGE tournament staff for Free Fire scrim hosting, squad disputes, or custom lobby support.",
  path: "/contact",
});

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
