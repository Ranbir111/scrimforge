"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin, Search, Swords } from "lucide-react";
import { FREE_FIRE_MAPS, SCRIM_STATUSES, SCRIM_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { EmptyState, Skeleton } from "@/components/ui/misc";

interface ScrimListItem {
  id: string;
  scrimCode: string;
  name: string;
  description: string;
  map: string;
  date: string;
  matchStartTime: string;
  numberOfMatches: number;
  maxTeamSlots: number;
  approvedCount: number;
  availableSlots: number;
  entryFee: number;
  prizePool: number;
  status: string;
  scoringMode: string;
  scoringName: string;
}

export default function ScrimsPage() {
  const [scrims, setScrims] = useState<ScrimListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [map, setMap] = useState("all");
  const [scoringMode, setScoringMode] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        status,
        map,
        scoringMode,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const res = await fetch(`/api/scrims?${qs.toString()}`);
      const json = await res.json();
      if (res.ok) setScrims(json.data.scrims || []);
    } finally {
      setLoading(false);
    }
  }, [search, status, map, scoringMode]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="min-h-screen bg-[#07080d] flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00ff88]">
            Battle Royale Tournaments
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-white">
            Free Fire Scrims
          </h1>
          <p className="mt-1 text-sm text-[#98a2b3]">
            Browse open lobbies, inspect scoring rules, and have your team captain submit one squad registration.
          </p>
        </div>

        <div className="mb-6 grid gap-3 rounded-2xl border border-white/[0.08] bg-[#10141e] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
            <input
              className="sf-input pl-9"
              placeholder="Search scrim name or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="sf-input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            {SCRIM_STATUSES.filter((s) => s !== "draft").map((s) => (
              <option key={s} value={s}>{SCRIM_STATUS_LABELS[s]}</option>
            ))}
          </select>
          <select className="sf-input" value={map} onChange={(e) => setMap(e.target.value)}>
            <option value="all">All Maps</option>
            {FREE_FIRE_MAPS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select className="sf-input" value={scoringMode} onChange={(e) => setScoringMode(e.target.value)}>
            <option value="all">All Scoring Modes</option>
            <option value="standard">Standard Scoring</option>
            <option value="custom">Custom Scoring</option>
          </select>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-60 rounded-2xl" />
            ))}
          </div>
        ) : scrims.length === 0 ? (
          <EmptyState
            icon={<Swords className="h-6 w-6" />}
            title="No scrims found"
            description="Try adjusting your filters or check back soon for newly scheduled tournaments."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {scrims.map((scrim) => (
              <Link
                key={scrim.id}
                href={`/scrims/${scrim.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#10141e] p-5 transition-all hover:border-[#00ff88]/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#38bdf8]">{scrim.scrimCode}</span>
                    <StatusBadge status={scrim.status} />
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-bold text-white group-hover:text-[#00ff88] transition-colors">
                    {scrim.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm text-[#98a2b3]">
                    {scrim.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge variant="muted">
                      <MapPin className="h-3 w-3" /> {scrim.map}
                    </Badge>
                    <Badge variant={scrim.scoringMode === "custom" ? "amber" : "blue"}>
                      {scrim.scoringMode}
                    </Badge>
                    <Badge variant="muted">{scrim.numberOfMatches} Matches</Badge>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3 text-center">
                    <div>
                      <p className="text-[10px] uppercase text-[#667085]">Slots</p>
                      <p className="font-display text-base font-bold text-white">
                        {scrim.approvedCount}/{scrim.maxTeamSlots}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#667085]">Entry</p>
                      <p className="font-display text-base font-bold text-[#00ff88]">
                        {formatCurrency(scrim.entryFee)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#667085]">Prize</p>
                      <p className="font-display text-base font-bold text-amber-300">
                        {scrim.prizePool > 0 ? formatCurrency(scrim.prizePool) : "Glory"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-[#98a2b3]">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(scrim.date)} · {scrim.matchStartTime}
                    </span>
                    <span className="font-semibold text-[#00ff88]">
                      {scrim.availableSlots} left →
                    </span>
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

