"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ShieldAlert,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/components/providers";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface PerfData {
  chartData: Array<{ label: string; points: number; kills: number }>;
}

interface ScheduleItem {
  matchId: string;
  name: string;
  map: string;
  scheduledTime: string;
  canAccessRoom: boolean;
  scrim: { id: string; name: string } | null;
}

export default function DashboardOverviewPage() {
  const { user, team } = useAuth();
  const [perf, setPerf] = useState<PerfData>({ chartData: [] });
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [pendingInvites, setPendingInvites] = useState(0);

  useEffect(() => {
    fetch("/api/player/performance")
      .then((r) => r.json())
      .then((j) => j.data && setPerf(j.data))
      .catch(() => {});
    fetch("/api/matches/schedule")
      .then((r) => r.json())
      .then((j) => setSchedule((j.data?.schedule || []).slice(0, 4)))
      .catch(() => {});
    fetch("/api/invitations")
      .then((r) => r.json())
      .then((j) => {
        const list = j.data?.invitations || [];
        setPendingInvites(list.filter((i: { status: string }) => i.status === "pending").length);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#00ff88]/20 bg-gradient-to-r from-[#00ff88]/10 via-[#10141e] to-[#00b4ff]/10 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00ff88]">
              Welcome back, {user?.role}
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">
              {user?.freeFireIgn}{" "}
              <span className="text-base font-normal text-[#98a2b3]">
                · UID {user?.freeFireUid}
              </span>
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link href="/dashboard/scrims">
                <Swords className="h-4 w-4" /> Browse Scrims
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/team">
                <Users className="h-4 w-4" /> {team ? "Manage Squad" : "Create Team"}
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs uppercase tracking-wider text-[#98a2b3]">Team Status</p>
            <p className="mt-2 font-display text-2xl font-bold text-white">
              {team ? `${team.name}` : "Free Agent"}
            </p>
            <div className="mt-2">
              {team ? (
                <Badge variant={team.eligible ? "neon" : "amber"}>
                  {team.eligible ? (
                    <><CheckCircle2 className="h-3 w-3" /> Eligible (4/4)</>
                  ) : (
                    <><ShieldAlert className="h-3 w-3" /> {team.mainCount}/4 Main</>
                  )}
                </Badge>
              ) : (
                <Link href="/dashboard/team" className="text-xs text-[#00ff88] hover:underline">
                  Create or join a squad →
                </Link>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs uppercase tracking-wider text-[#98a2b3]">Pending Invites</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#38bdf8]">
              {pendingInvites}
            </p>
            <Link href="/dashboard/invitations" className="mt-2 inline-block text-xs text-[#98a2b3] hover:text-white">
              Review invitations →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs uppercase tracking-wider text-[#98a2b3]">Squad Booyahs</p>
            <p className="mt-2 font-display text-3xl font-bold text-amber-300">
              {team?.stats?.booyahs ?? 0}
            </p>
            <p className="mt-2 text-xs text-[#667085]">
              {team?.stats?.totalKills ?? 0} total kills
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs uppercase tracking-wider text-[#98a2b3]">Squad Points</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#00ff88]">
              {team?.stats?.totalPoints ?? 0}
            </p>
            <p className="mt-2 text-xs text-[#667085]">
              {team?.stats?.matchesPlayed ?? 0} published matches
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#00ff88]" /> Squad Points Trend
            </CardTitle>
            <Link href="/dashboard/performance" className="text-xs text-[#38bdf8] hover:underline">
              Full History →
            </Link>
          </CardHeader>
          <CardContent>
            {perf.chartData.length === 0 ? (
              <div className="flex h-60 flex-col items-center justify-center text-center text-sm text-[#98a2b3]">
                Play in approved scrims and once results are published your trend chart will appear here.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={perf.chartData}>
                    <defs>
                      <linearGradient id="neonFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00ff88" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#00ff88" stopOpacity={0} />
                      </linearGradient>
                    </defs>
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
                    <Area
                      type="monotone"
                      dataKey="points"
                      stroke="#00ff88"
                      fillOpacity={1}
                      fill="url(#neonFill)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-[#38bdf8]" /> Upcoming Rooms
            </CardTitle>
            <Link href="/dashboard/schedule" className="text-xs text-[#00ff88] hover:underline">
              View All
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {schedule.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#98a2b3]">
                <ClipboardList className="mx-auto mb-2 h-8 w-8 text-[#667085]" />
                No approved matches scheduled yet.
              </div>
            ) : (
              schedule.map((m) => (
                <Link
                  key={m.matchId}
                  href="/dashboard/schedule"
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3 hover:border-[#00ff88]/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {m.scrim?.name} · {m.name}
                    </p>
                    <p className="text-xs text-[#98a2b3]">
                      {m.map} · {m.scheduledTime || "TBD"}
                    </p>
                  </div>
                  <StatusBadge status={m.canAccessRoom ? "approved" : "pending"} />
                </Link>
              ))
            )}
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/dashboard/registrations">
                My Registrations <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

