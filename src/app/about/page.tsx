import type { Metadata } from "next";
import { CheckCircle2, ShieldCheck, SlidersHorizontal, Trophy } from "lucide-react";
import { DEFAULT_PLACEMENT_POINTS } from "@/lib/constants";
import { buildMetadata } from "@/lib/seo";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = buildMetadata({
  title: "About Free Fire Scrims & Tournament Rules",
  description:
    "Learn how SCRIMFORGE powers competitive Free Fire scrims and Free Fire tournaments with verified 4-player rosters, Standard & Custom scoring engines, and official point tables.",
  path: "/about",
  keywords: [
    "free fire scrim rules",
    "free fire tournament scoring system",
    "free fire battle royale points",
  ],
});

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#07080d] flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 space-y-10">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00ff88]">
            About SCRIMFORGE
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-5xl">
            Built for Serious Free Fire Competition
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#98a2b3] sm:text-base">
            SCRIMFORGE replaces messy spreadsheets and chat-based lobby signups with a secure, database-driven esports platform featuring automated roster snapshots, dual scoring engines, versioned publishing, and protected room credentials.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              title: "Captain-Led Integrity",
              desc: "Only team captains can submit squad registrations. Every 4-player main roster is verified and snapshotted at registration time.",
              icon: ShieldCheck,
            },
            {
              title: "Dual Scoring Engine",
              desc: "Supports both official Standard Free Fire Battle Royale scoring and fully customizable tournament rulesets saved per scrim.",
              icon: SlidersHorizontal,
            },
            {
              title: "Transparent Publishing",
              desc: "Draft results stay private until approved. Corrections after publication keep full version history and audit trails.",
              icon: Trophy,
            },
          ].map((item) => (
            <Card key={item.title}>
              <CardContent className="p-6">
                <item.icon className="mb-3 h-7 w-7 text-[#00ff88]" />
                <h2 className="font-display text-xl font-bold text-white">{item.title}</h2>
                <p className="mt-2 text-sm text-[#98a2b3]">{item.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Default Standard Free Fire Scoring</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {DEFAULT_PLACEMENT_POINTS.map((p) => (
                <div
                  key={p.rank}
                  className="rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3 text-center"
                >
                  <p className="text-xs text-[#98a2b3]">#{p.rank}</p>
                  <p className="font-display text-xl font-bold text-[#00ff88]">{p.points} pts</p>
                </div>
              ))}
            </div>
            <p className="flex items-center gap-2 text-sm text-[#d0d5dd]">
              <CheckCircle2 className="h-4 w-4 text-[#00ff88]" />
              Kill Points: 1 Kill = 1 Point · Total = Placement Points + Kill Points (+ optional custom bonuses/deductions).
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}

