"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Crown, Trophy, Users } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton, TeamAvatar } from "@/components/ui/misc";

interface TeamDetail {
  team: {
    id: string;
    teamCode: string;
    name: string;
    tag: string;
    logo: string;
    description: string;
    eligible: boolean;
    captain: { id: string; username: string; freeFireIgn: string } | null;
    mainPlayers: Array<{ id: string; username: string; freeFireIgn: string }>;
    substitutes: Array<{ id: string; username: string; freeFireIgn: string }>;
    stats: {
      matchesPlayed: number;
      scrimsPlayed: number;
      scrimsWon: number;
      booyahs: number;
      totalKills: number;
      totalPoints: number;
    };
  };
  recentResults: Array<{
    id: string;
    scrim: { id: string; name: string; map: string } | null;
    match: { name: string } | null;
    placement: number | null;
    kills: number;
    totalPoints: number;
    isBooyah: boolean;
  }>;
}

export default function TeamDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<TeamDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/teams/${params.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setData(j?.data ?? null))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07080d]">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-10 space-y-6">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </main>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#07080d]">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="font-display text-3xl font-bold text-white">Team Not Found</h1>
          <Button asChild className="mt-6">
            <Link href="/teams">Back to Teams</Link>
          </Button>
        </main>
      </div>
    );
  }

  const { team, recentResults } = data;

  return (
    <div className="min-h-screen bg-[#07080d] flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 space-y-6">
        <div className="flex flex-col gap-5 rounded-2xl border border-white/[0.08] bg-[#10141e] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <TeamAvatar name={team.name} tag={team.tag} logo={team.logo} size="lg" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-[#38bdf8]">{team.teamCode}</span>
                <Badge variant={team.eligible ? "neon" : "amber"}>
                  {team.eligible ? "Scrim Eligible" : "Recruiting"}
                </Badge>
              </div>
              <h1 className="font-display text-3xl font-bold text-white">
                {team.name} <span className="text-[#00ff88]">[{team.tag}]</span>
              </h1>
              <p className="mt-1 text-sm text-[#98a2b3]">
                {team.description || "Competitive Free Fire squad on SCRIMFORGE."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 text-center">
            {[
              { label: "Matches", val: team.stats.matchesPlayed },
              { label: "Booyahs", val: team.stats.booyahs },
              { label: "Kills", val: team.stats.totalKills },
              { label: "Points", val: team.stats.totalPoints },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-white/[0.06] bg-[#0a0d14] px-3 py-2">
                <p className="text-[10px] uppercase text-[#667085]">{s.label}</p>
                <p className="font-display text-xl font-bold text-[#00ff88]">{s.val}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-[#00ff88]" /> Active Roster
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {team.mainPlayers.map((p) => {
                const isCap = team.captain?.id === p.id;
                return (
                  <div key={p.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3">
                    <div>
                      <p className="flex items-center gap-1.5 font-semibold text-white">
                        {isCap && <Crown className="h-4 w-4 text-amber-300" />}
                        {p.freeFireIgn}
                      </p>
                      <p className="text-xs text-[#98a2b3]">@{p.username}</p>
                    </div>
                    <Badge variant={isCap ? "gold" : "neon"}>
                      {isCap ? "Captain" : "Main"}
                    </Badge>
                  </div>
                );
              })}
              {team.substitutes.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0a0d14]/60 p-3">
                  <div>
                    <p className="font-semibold text-[#d0d5dd]">{p.freeFireIgn}</p>
                    <p className="text-xs text-[#667085]">@{p.username}</p>
                  </div>
                  <Badge variant="muted">Substitute</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-300" /> Published Match History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recentResults.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#98a2b3]">
                  No published match results recorded yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {recentResults.map((r) => (
                    <div key={r.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {r.scrim?.name || "Scrim"} · {r.match?.name || "Match"}
                        </p>
                        <p className="text-xs text-[#98a2b3]">
                          Rank #{r.placement ?? "—"} · {r.kills} Kills
                        </p>
                      </div>
                      <span className="font-display text-lg font-bold text-[#00ff88]">
                        {r.totalPoints} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}

