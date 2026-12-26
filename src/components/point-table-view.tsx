"use client";

import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Search, Trophy } from "lucide-react";
import type { StandingEntry } from "@/lib/scoring";
import { exportStandingsCsv, exportStandingsPdf } from "@/lib/exports";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TeamAvatar } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export function PointTableView({
  title,
  subtitle,
  scoringMode,
  mode,
  standings,
  showExports = true,
  searchable = true,
}: {
  title: string;
  subtitle?: string;
  scoringMode: "standard" | "custom";
  mode: "match" | "overall";
  standings: StandingEntry[];
  showExports?: boolean;
  searchable?: boolean;
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return standings;
    return standings.filter(
      (s) =>
        s.teamName.toLowerCase().includes(q) ||
        s.teamTag.toLowerCase().includes(q)
    );
  }, [standings, search]);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#10141e]">
      <div className="flex flex-col gap-3 border-b border-white/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-xl font-bold text-white">
              {title}
            </h3>
            <Badge variant={scoringMode === "custom" ? "amber" : "blue"}>
              {scoringMode === "custom" ? "Custom Scoring" : "Standard Scoring"}
            </Badge>
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-[#98a2b3]">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {searchable && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#667085]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search team..."
                className="h-8 w-44 rounded-lg border border-white/10 bg-[#0b0e15] pl-8 pr-3 text-xs text-white placeholder-[#667085] outline-none focus:border-[#00ff88]"
              />
            </div>
          )}
          {showExports && standings.length > 0 && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportStandingsCsv(title, standings, mode)}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#00ff88]" />
                CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  exportStandingsPdf(
                    title,
                    subtitle ||
                      `${scoringMode.toUpperCase()} SCORING · SCRIMFORGE`,
                    standings,
                    mode
                  )
                }
              >
                <Download className="h-3.5 w-3.5 text-[#38bdf8]" />
                PDF
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.06] bg-[#0b0e15]/80 text-[11px] font-semibold uppercase tracking-wider text-[#98a2b3]">
              <th className="px-4 py-3 text-center w-16">Rank</th>
              <th className="px-4 py-3">Team</th>
              {mode === "overall" && (
                <th className="px-3 py-3 text-center">Matches</th>
              )}
              <th className="px-3 py-3 text-center">Booyah</th>
              <th className="px-3 py-3 text-center">
                {mode === "match" ? "Placement" : "Place Pts"}
              </th>
              <th className="px-3 py-3 text-center">Kills</th>
              <th className="px-3 py-3 text-center">Kill Pts</th>
              <th className="px-3 py-3 text-center">Adj.</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={mode === "overall" ? 9 : 8}
                  className="px-4 py-10 text-center text-sm text-[#667085]"
                >
                  No teams match your search.
                </td>
              </tr>
            ) : (
              filtered.map((row) => {
                const isTop1 = row.rank === 1;
                const isTop2 = row.rank === 2;
                const isTop3 = row.rank === 3;
                const adj = Math.round((row.bonusPoints - row.deductionPoints) * 100) / 100;

                return (
                  <tr
                    key={row.teamId}
                    className={cn(
                      "transition-colors hover:bg-white/[0.03]",
                      isTop1 && "bg-yellow-400/[0.05]",
                      isTop2 && "bg-slate-300/[0.04]",
                      isTop3 && "bg-amber-600/[0.04]"
                    )}
                  >
                    <td className="px-4 py-3 text-center">
                      <span
                        className={cn(
                          "inline-flex h-7 w-7 items-center justify-center rounded-lg font-display text-sm font-bold",
                          isTop1 && "bg-yellow-400/20 text-yellow-300 border border-yellow-400/40",
                          isTop2 && "bg-slate-300/20 text-slate-200 border border-slate-300/35",
                          isTop3 && "bg-amber-600/20 text-amber-300 border border-amber-500/35",
                          !isTop1 && !isTop2 && !isTop3 && "text-[#98a2b3]"
                        )}
                      >
                        {row.rank}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <TeamAvatar
                          name={row.teamName}
                          tag={row.teamTag}
                          logo={row.teamLogo}
                          size="sm"
                        />
                        <div>
                          <p className="font-semibold text-white">
                            {row.teamName}
                          </p>
                          <p className="text-[11px] font-medium text-[#98a2b3]">
                            [{row.teamTag}]
                            {row.participationStatus === "absent" && (
                              <span className="ml-2 text-amber-400">ABSENT</span>
                            )}
                            {row.participationStatus === "disqualified" && (
                              <span className="ml-2 text-rose-400">DQ</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    {mode === "overall" && (
                      <td className="px-3 py-3 text-center text-[#d0d5dd]">
                        {row.matches}
                      </td>
                    )}
                    <td className="px-3 py-3 text-center">
                      {row.booyahs > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-yellow-400/15 px-2 py-0.5 text-xs font-bold text-yellow-300">
                          <Trophy className="h-3 w-3" />
                          {row.booyahs}
                        </span>
                      ) : (
                        <span className="text-[#667085]">0</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center text-[#d0d5dd]">
                      {mode === "match"
                        ? row.placement
                          ? `#${row.placement} (${row.placementPoints})`
                          : "—"
                        : row.placementPoints}
                    </td>
                    <td className="px-3 py-3 text-center font-medium text-[#38bdf8]">
                      {row.kills}
                    </td>
                    <td className="px-3 py-3 text-center text-[#d0d5dd]">
                      {row.killPoints}
                    </td>
                    <td
                      className={cn(
                        "px-3 py-3 text-center text-xs font-medium",
                        adj > 0
                          ? "text-[#00ff88]"
                          : adj < 0
                          ? "text-rose-400"
                          : "text-[#667085]"
                      )}
                    >
                      {adj > 0 ? `+${adj}` : adj < 0 ? adj : "0"}
                    </td>
                    <td className="px-4 py-3 text-right font-display text-lg font-bold text-[#00ff88]">
                      {row.totalPoints}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

