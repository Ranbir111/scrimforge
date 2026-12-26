"use client";

import { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, Skeleton } from "@/components/ui/misc";

interface PerfResponse {
  results: Array<{
    id: string;
    scrimName: string;
    map: string;
    matchName: string;
    placement: number | null;
    kills: number;
    placementPoints: number;
    killPoints: number;
    bonusPoints: number;
    deductionPoints: number;
    totalPoints: number;
    isBooyah: boolean;
  }>;
  chartData: Array<{ label: string; points: number; kills: number }>;
}

export default function PerformancePage() {
  const [data, setData] = useState<PerfResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/player/performance")
      .then((r) => r.json())
      .then((j) => setData(j.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton className="h-80 w-full rounded-2xl" />;

  if (!data || data.results.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-6 w-6" />}
        title="No published match history yet"
        description="Once your squad competes and match results are published, detailed charts and logs appear here."
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Match Points & Kills Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="label" stroke="#98a2b3" fontSize={12} />
                <YAxis stroke="#98a2b3" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#10141e",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "10px",
                  }}
                />
                <Bar dataKey="points" name="Total Points" fill="#00ff88" radius={[6, 6, 0, 0]} />
                <Bar dataKey="kills" name="Kills" fill="#00b4ff" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Published Match Log</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-[#98a2b3]">
                <th className="py-2.5 pr-4">Scrim / Match</th>
                <th className="py-2.5 px-3 text-center">Map</th>
                <th className="py-2.5 px-3 text-center">Placement</th>
                <th className="py-2.5 px-3 text-center">Place Pts</th>
                <th className="py-2.5 px-3 text-center">Kills</th>
                <th className="py-2.5 px-3 text-center">Kill Pts</th>
                <th className="py-2.5 pl-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {data.results.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-white">{r.scrimName}</p>
                    <p className="text-xs text-[#98a2b3]">{r.matchName}</p>
                  </td>
                  <td className="py-3 px-3 text-center text-[#98a2b3]">{r.map}</td>
                  <td className="py-3 px-3 text-center font-semibold text-white">
                    {r.placement ? `#${r.placement}` : "—"}
                  </td>
                  <td className="py-3 px-3 text-center text-[#d0d5dd]">{r.placementPoints}</td>
                  <td className="py-3 px-3 text-center text-[#38bdf8]">{r.kills}</td>
                  <td className="py-3 px-3 text-center text-[#d0d5dd]">{r.killPoints}</td>
                  <td className="py-3 pl-3 text-right font-display text-lg font-bold text-[#00ff88]">
                    {r.totalPoints}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

