"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Trophy } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { EmptyState, Skeleton, TeamAvatar } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

interface RankingTeam {
  rank: number;
  id: string;
  teamCode: string;
  name: string;
  tag: string;
  logo: string;
  matchesPlayed: number;
  scrimsPlayed: number;
  scrimsWon: number;
  booyahs: number;
  totalKills: number;
  totalPoints: number;
}

export default function RankingsPage() {
  const [rankings, setRankings] = useState<RankingTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      fetch(`/api/rankings?search=${encodeURIComponent(search.trim())}`)
        .then((r) => r.json())
        .then((j) => setRankings(j.data?.rankings || []))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="min-h-screen bg-[#07080d] flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#38bdf8]">
              Cumulative Published Performance
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold text-white">
              Global Team Rankings
            </h1>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
            <input
              className="sf-input pl-9"
              placeholder="Search squad..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : rankings.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-6 w-6" />}
            title="No ranked teams yet"
            description="Teams are automatically ranked once published tournament match results are recorded."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#10141e]">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] bg-[#0b0e15] text-[11px] font-semibold uppercase tracking-wider text-[#98a2b3]">
                  <th className="px-4 py-3 text-center w-16">Rank</th>
                  <th className="px-4 py-3">Squad</th>
                  <th className="px-3 py-3 text-center">Scrims</th>
                  <th className="px-3 py-3 text-center">Titles</th>
                  <th className="px-3 py-3 text-center">Matches</th>
                  <th className="px-3 py-3 text-center">Booyahs</th>
                  <th className="px-3 py-3 text-center">Kills</th>
                  <th className="px-4 py-3 text-right">Total Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rankings.map((r) => (
                  <tr
                    key={r.id}
                    className={cn(
                      "hover:bg-white/[0.03]",
                      r.rank === 1 && "bg-yellow-400/[0.05]",
                      r.rank === 2 && "bg-slate-300/[0.03]",
                      r.rank === 3 && "bg-amber-600/[0.03]"
                    )}
                  >
                    <td className="px-4 py-3 text-center font-display text-lg font-bold text-white">
                      #{r.rank}
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/teams/${r.id}`} className="flex items-center gap-3 hover:text-[#00ff88]">
                        <TeamAvatar name={r.name} tag={r.tag} logo={r.logo} size="sm" />
                        <div>
                          <p className="font-semibold text-white">{r.name}</p>
                          <p className="text-xs text-[#98a2b3]">[{r.tag}] · {r.teamCode}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-center text-[#d0d5dd]">{r.scrimsPlayed}</td>
                    <td className="px-3 py-3 text-center font-semibold text-yellow-300">{r.scrimsWon}</td>
                    <td className="px-3 py-3 text-center text-[#d0d5dd]">{r.matchesPlayed}</td>
                    <td className="px-3 py-3 text-center text-amber-300 font-semibold">{r.booyahs}</td>
                    <td className="px-3 py-3 text-center text-[#38bdf8]">{r.totalKills}</td>
                    <td className="px-4 py-3 text-right font-display text-xl font-bold text-[#00ff88]">
                      {r.totalPoints}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

