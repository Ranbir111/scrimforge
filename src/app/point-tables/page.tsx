"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Clock, Trophy } from "lucide-react";
import type { StandingEntry } from "@/lib/scoring";
import { formatDateTime } from "@/lib/utils";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PointTableView } from "@/components/point-table-view";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Skeleton } from "@/components/ui/misc";

interface PointTablesResponse {
  scrims: Array<{
    id: string;
    name: string;
    scrimCode: string;
    scoringMode: "standard" | "custom";
  }>;
  selectedScrim: {
    id: string;
    name: string;
    scrimCode: string;
    map: string;
    scoringMode: "standard" | "custom";
  } | null;
  matches: Array<{
    id: string;
    matchNumber: number;
    name: string;
    map: string;
    published: boolean;
    publishedAt: string | null;
    version: number;
  }>;
  overall: {
    version: number;
    publishedAt: string;
    scoringMode: "standard" | "custom";
    standings: StandingEntry[];
    correctionReason: string;
  } | null;
  matchTable: {
    matchId: string;
    version: number;
    publishedAt: string;
    scoringMode: "standard" | "custom";
    standings: StandingEntry[];
    correctionReason: string;
  } | null;
  resultsAwaited: boolean;
}

function PointTablesContent() {
  const searchParams = useSearchParams();
  const initialScrimId = searchParams.get("scrimId") || "";
  const [scrimId, setScrimId] = useState(initialScrimId);
  const [matchId, setMatchId] = useState<string>("overall");
  const [data, setData] = useState<PointTablesResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (sid: string, mid: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (sid) qs.set("scrimId", sid);
      if (mid && mid !== "overall") qs.set("matchId", mid);
      const res = await fetch(`/api/point-tables?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok) {
        setData(json.data);
        if (!sid && json.data?.selectedScrim?.id) {
          setScrimId(json.data.selectedScrim.id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(scrimId, matchId);
  }, [scrimId, matchId, load]);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00ff88]">
            Official Published Standings
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-white">
            Point Tables
          </h1>
          <p className="mt-1 text-sm text-[#98a2b3]">
            Only administrator-published match results appear here. Drafts remain hidden until official release.
          </p>
        </div>

        {data && data.scrims.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <select
              className="sf-input sm:w-64"
              value={scrimId}
              onChange={(e) => {
                setScrimId(e.target.value);
                setMatchId("overall");
              }}
            >
              {data.scrims.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.scrimCode})
                </option>
              ))}
            </select>
            <select
              className="sf-input sm:w-48"
              value={matchId}
              onChange={(e) => setMatchId(e.target.value)}
            >
              <option value="overall">Overall Leaderboard</option>
              {data.matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} {m.published ? "" : "(Awaited)"}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <Skeleton className="h-96 w-full rounded-2xl" />
      ) : !data?.selectedScrim ? (
        <EmptyState
          icon={<Trophy className="h-6 w-6" />}
          title="No scrims available"
          description="Published tournament point tables will appear once scrims are created and results are finalized."
        />
      ) : matchId === "overall" ? (
        data.overall ? (
          <div className="space-y-3">
            {data.overall.correctionReason && (
              <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-200">
                Latest update (v{data.overall.version}): {data.overall.correctionReason}
              </div>
            )}
            <PointTableView
              title={`${data.selectedScrim.name} — Overall Standings`}
              subtitle={`Published v${data.overall.version} · ${formatDateTime(data.overall.publishedAt)}`}
              scoringMode={data.overall.scoringMode}
              mode="overall"
              standings={data.overall.standings}
            />
          </div>
        ) : (
          <EmptyState
            icon={<Clock className="h-6 w-6" />}
            title="Results Awaited"
            description="No official match results have been published for this scrim yet. Check back after the lobby concludes."
          />
        )
      ) : data.matchTable ? (
        <div className="space-y-3">
          {data.matchTable.correctionReason && (
            <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-200">
              Official Correction (v{data.matchTable.version}): {data.matchTable.correctionReason}
            </div>
          )}
          <PointTableView
            title={`${data.selectedScrim.name} — ${
              data.matches.find((m) => m.id === matchId)?.name || "Match"
            }`}
            subtitle={`Published v${data.matchTable.version} · ${formatDateTime(data.matchTable.publishedAt)}`}
            scoringMode={data.matchTable.scoringMode}
            mode="match"
            standings={data.matchTable.standings}
          />
        </div>
      ) : (
        <EmptyState
          icon={<Clock className="h-6 w-6" />}
          title="Results Awaited"
          description="Results for this match have not been published yet."
          action={<Badge variant="amber">Drafts are hidden from public view</Badge>}
        />
      )}
    </main>
  );
}

export default function PointTablesPage() {
  return (
    <div className="min-h-screen bg-[#07080d] flex flex-col">
      <Navbar />
      <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12"><Skeleton className="h-96 w-full" /></div>}>
        <PointTablesContent />
      </Suspense>
      <Footer />
    </div>
  );
}

