"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/misc";

interface AdminOverview {
  kpis: {
    totalPlayers: number;
    totalTeams: number;
    eligibleTeams: number;
    totalScrims: number;
    openScrims: number;
    pendingRegistrations: number;
    approvedRegistrations: number;
    publishedMatches: number;
    draftMatches: number;
  };
  charts: {
    registrationsTrend: Array<{ date: string; registrations: number }>;
    topTeams: Array<{ name: string; fullName: string; points: number; kills: number }>;
  };
  recentLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    actorName: string;
    reason: string;
    createdAt: string;
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverview | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => j.data && setData(j.data));
  }, []);

  if (!data) return <Skeleton className="h-96 w-full rounded-2xl" />;

  const kpis = [
    { label: "Players", value: data.kpis.totalPlayers, sub: "Active accounts", color: "text-white" },
    { label: "Active Teams", value: data.kpis.totalTeams, sub: `${data.kpis.eligibleTeams} eligible (4/4)`, color: "text-[#38bdf8]" },
    { label: "Pending Approvals", value: data.kpis.pendingRegistrations, sub: `${data.kpis.approvedRegistrations} approved`, color: "text-amber-300", href: "/admin/registrations" },
    { label: "Published Matches", value: data.kpis.publishedMatches, sub: `${data.kpis.draftMatches} drafts awaiting`, color: "text-[#00ff88]", href: "/admin/matches" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardContent className="p-5">
              <p className="text-xs uppercase tracking-wider text-[#98a2b3]">{k.label}</p>
              <p className={`mt-2 font-display text-4xl font-bold ${k.color}`}>{k.value}</p>
              <p className="mt-1 text-xs text-[#667085]">
                {k.href ? (
                  <Link href={k.href} className="hover:text-[#00ff88] underline-offset-2 hover:underline">
                    {k.sub} →
                  </Link>
                ) : k.sub}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Registrations Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              {data.charts.registrationsTrend.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-[#98a2b3]">
                  No registration activity yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.charts.registrationsTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" stroke="#98a2b3" fontSize={11} />
                    <YAxis stroke="#98a2b3" fontSize={11} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: "#10141e", border: "1px solid rgba(255,255,255,0.12)" }} />
                    <Line type="monotone" dataKey="registrations" stroke="#00b4ff" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Squads (Published Points)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              {data.charts.topTeams.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-[#98a2b3]">
                  Publish match results to populate team analytics.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.topTeams}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#98a2b3" fontSize={12} />
                    <YAxis stroke="#98a2b3" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: "#10141e", border: "1px solid rgba(255,255,255,0.12)" }} />
                    <Bar dataKey="points" name="Points" fill="#00ff88" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="kills" name="Kills" fill="#00b4ff" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Audit Trail</CardTitle>
          <Link href="/admin/audit-logs" className="text-xs text-[#38bdf8] hover:underline">
            View All Logs →
          </Link>
        </CardHeader>
        <CardContent>
          {data.recentLogs.length === 0 ? (
            <p className="text-sm text-[#98a2b3]">No audit events recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {data.recentLogs.map((l) => (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0a0d14] px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Badge variant="blue">{l.entityType}</Badge>
                    <span className="font-semibold text-white">{l.action.replace(/_/g, " ")}</span>
                    <span className="text-[#98a2b3]">by {l.actorName}</span>
                  </div>
                  <span className="text-[#667085]">{formatDateTime(l.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

