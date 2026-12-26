"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, Shield, Trophy } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Skeleton, TeamAvatar } from "@/components/ui/misc";

interface PublicTeam {
  id: string;
  teamCode: string;
  name: string;
  tag: string;
  logo: string;
  description: string;
  mainCount: number;
  eligible: boolean;
  captain: { username: string; freeFireIgn: string } | null;
  stats: {
    matchesPlayed: number;
    booyahs: number;
    totalKills: number;
    totalPoints: number;
  };
}

export default function TeamsPage() {
  const [teams, setTeams] = useState<PublicTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("points");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ sort, ...(search.trim() ? { search: search.trim() } : {}) });
      const res = await fetch(`/api/teams?${qs.toString()}`);
      const json = await res.json();
      if (res.ok) setTeams(json.data.teams || []);
    } finally {
      setLoading(false);
    }
  }, [search, sort]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="min-h-screen bg-[#07080d] flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#38bdf8]">
            Registered Rosters
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-white">Teams Directory</h1>
        </div>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
            <input
              className="sf-input pl-9"
              placeholder="Search team name, tag, or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="sf-input sm:w-56" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="points">Sort by Total Points</option>
            <option value="booyahs">Sort by Booyahs</option>
            <option value="kills">Sort by Kills</option>
            <option value="newest">Newest Teams</option>
          </select>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
          </div>
        ) : teams.length === 0 ? (
          <EmptyState
            icon={<Shield className="h-6 w-6" />}
            title="No teams found"
            description="No active squads match your search criteria."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {teams.map((t) => (
              <Link
                key={t.id}
                href={`/teams/${t.id}`}
                className="group rounded-2xl border border-white/[0.08] bg-[#10141e] p-5 transition-all hover:border-[#00ff88]/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <TeamAvatar name={t.name} tag={t.tag} logo={t.logo} />
                    <div>
                      <h2 className="font-display text-xl font-bold text-white group-hover:text-[#00ff88]">
                        {t.name}
                      </h2>
                      <p className="text-xs text-[#98a2b3]">
                        [{t.tag}] · {t.teamCode}
                      </p>
                    </div>
                  </div>
                  <Badge variant={t.eligible ? "neon" : "amber"}>
                    {t.mainCount}/4
                  </Badge>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3 text-center">
                  <div>
                    <p className="text-[10px] uppercase text-[#667085]">Booyahs</p>
                    <p className="font-display text-base font-bold text-amber-300 flex items-center justify-center gap-1">
                      <Trophy className="h-3.5 w-3.5" /> {t.stats.booyahs}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#667085]">Kills</p>
                    <p className="font-display text-base font-bold text-[#38bdf8]">
                      {t.stats.totalKills}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#667085]">Points</p>
                    <p className="font-display text-base font-bold text-[#00ff88]">
                      {t.stats.totalPoints}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

