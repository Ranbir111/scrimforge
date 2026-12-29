"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Shield,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { ScoringConfigSnapshot, StandingEntry } from "@/lib/scoring";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { useAuth } from "@/components/providers";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PointTableView } from "@/components/point-table-view";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton, TeamAvatar } from "@/components/ui/misc";

interface ScrimDetailPayload {
  scrim: {
    id: string;
    scrimCode: string;
    name: string;
    description: string;
    map: string;
    date: string;
    registrationDeadline: string;
    matchStartTime: string;
    numberOfMatches: number;
    minTeamSlots: number;
    maxTeamSlots: number;
    approvedCount: number;
    pendingCount: number;
    availableSlots: number;
    entryFee: number;
    prizePool: number;
    rules: string;
    status: string;
    startMode?: "auto" | "manual";
    cancellationReason?: string;
    requireApproval: boolean;
    scoringMode: "standard" | "custom";
    scoringConfigSnapshot: ScoringConfigSnapshot;
  };
  matches: Array<{
    id: string;
    matchNumber: number;
    name: string;
    map: string;
    scheduledTime: string;
    status: string;
    resultStatus: string;
    publishedAt: string | null;
  }>;
  approvedTeams: Array<{
    registrationId: string;
    teamId: string;
    teamName: string;
    teamTag: string;
    teamLogo: string;
    captainIgn: string;
  }>;
  myRegistration: {
    id: string;
    status: string;
    reviewNote: string;
  } | null;
  overallPointTable: {
    version: number;
    publishedAt: string;
    scoringMode: "standard" | "custom";
    standings: StandingEntry[];
  } | null;
}

export default function ScrimDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, team } = useAuth();
  const [data, setData] = useState<ScrimDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/scrims/${params.id}`, { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setData(json.data);
      else setData(null);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRegister = async () => {
    setRegistering(true);
    try {
      const res = await fetch(`/api/scrims/${params.id}/register`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Registration failed.");
        return;
      }
      toast.success(
        json.data.registration.status === "approved"
          ? "Your squad is registered and approved!"
          : "Team registration submitted! Awaiting admin approval."
      );
      await load();
    } catch {
      toast.error("Network error.");
    } finally {
      setRegistering(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm("Cancel your team's registration for this scrim?")) return;
    setRegistering(true);
    try {
      const res = await fetch(`/api/scrims/${params.id}/register`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Cancelled by captain" }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not cancel registration.");
        return;
      }
      toast.success("Registration cancelled.");
      await load();
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07080d]">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-10 space-y-6">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </main>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#07080d]">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h1 className="font-display text-3xl font-bold text-white">Scrim Not Found</h1>
          <Button asChild className="mt-6">
            <Link href="/scrims">Back to Scrims</Link>
          </Button>
        </main>
      </div>
    );
  }

  const { scrim, matches, approvedTeams, myRegistration, overallPointTable } = data;
  const deadlinePassed = new Date() > new Date(scrim.registrationDeadline);
  const startMatch = /^(\d{1,2}):(\d{2})/.exec(scrim.matchStartTime || "");
  const startAt = new Date(scrim.date);
  if (startMatch) {
    startAt.setHours(Number(startMatch[1]), Number(startMatch[2]), 0, 0);
  }
  const hasStarted = new Date() >= startAt;
  const canCaptainRegister =
    Boolean(user) &&
    Boolean(team?.isCaptain) &&
    team?.eligible &&
    scrim.status === "registration_open" &&
    !deadlinePassed &&
    !hasStarted &&
    scrim.availableSlots > 0 &&
    !myRegistration;

  return (
    <div className="min-h-screen bg-[#07080d] flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 space-y-8">
        {/* Header Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#38bdf8]">
                  {scrim.scrimCode}
                </span>
                <StatusBadge status={scrim.status} />
                <Badge variant={scrim.startMode === "manual" ? "muted" : "neon"}>
                  {scrim.startMode === "manual" ? "Manual Start" : "Auto Start"}
                </Badge>
                <StatusBadge status={scrim.scoringMode} />
                <Badge variant="muted">
                  <MapPin className="h-3 w-3" /> {scrim.map}
                </Badge>
              </div>
              <h1 className="font-display text-4xl font-bold text-white">
                {scrim.name}
              </h1>
              <p className="max-w-3xl text-sm text-[#98a2b3]">{scrim.description}</p>
              <div className="flex flex-wrap gap-5 pt-2 text-xs text-[#d0d5dd]">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#00ff88]" />
                  {formatDate(scrim.date)} · {scrim.matchStartTime}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-amber-300" />
                  Deadline: {formatDateTime(scrim.registrationDeadline)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#38bdf8]" />
                  {scrim.approvedCount}/{scrim.maxTeamSlots} Approved (Min {scrim.minTeamSlots || 2} · {scrim.availableSlots} open)
                </span>
                <span className="flex items-center gap-1.5">
                  <Trophy className="h-4 w-4 text-amber-300" />
                  Prize: {scrim.prizePool > 0 ? formatCurrency(scrim.prizePool) : "Glory"}
                </span>
              </div>
            </div>

            {/* Captain Registration Panel */}
            <div className="w-full shrink-0 rounded-2xl border border-white/[0.08] bg-[#0a0d14] p-5 lg:w-80">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#98a2b3]">
                Team Registration
              </p>

              {scrim.status === "cancelled" && scrim.cancellationReason && (
                <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {scrim.cancellationReason}
                </div>
              )}
              {myRegistration ? (
                <div className="mt-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white">Your Squad</span>
                    <StatusBadge status={myRegistration.status} />
                  </div>
                  {myRegistration.reviewNote && (
                    <p className="text-xs text-[#98a2b3]">
                      Note: {myRegistration.reviewNote}
                    </p>
                  )}
                  {(myRegistration.status === "pending" ||
                    myRegistration.status === "approved") &&
                    team?.isCaptain &&
                    !["ongoing", "completed"].includes(scrim.status) && (
                      <Button
                        variant="destructive"
                        size="sm"
                        className="w-full"
                        onClick={handleCancel}
                        disabled={registering}
                      >
                        Cancel Registration
                      </Button>
                    )}
                </div>
              ) : !user ? (
                <div className="mt-3 space-y-3">
                  <p className="text-xs text-[#98a2b3]">
                    Team captains must sign in to register their 4-player squad.
                  </p>
                  <Button asChild className="w-full">
                    <Link href="/login">Sign In to Register</Link>
                  </Button>
                </div>
              ) : !team ? (
                <div className="mt-3 space-y-3">
                  <p className="text-xs text-[#98a2b3]">
                    You need an active team with 4 main players to compete.
                  </p>
                  <Button asChild className="w-full">
                    <Link href="/dashboard/team">Create Squad</Link>
                  </Button>
                </div>
              ) : !team.isCaptain ? (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs text-amber-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  Only your team captain can submit the registration for [{team.tag}].
                </div>
              ) : !team.eligible ? (
                <div className="mt-3 space-y-2">
                  <div className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs text-amber-200">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    Your squad has {team.mainCount}/4 main players. Fill all 4 slots before registering.
                  </div>
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href="/dashboard/team">Manage Roster</Link>
                  </Button>
                </div>
              ) : canCaptainRegister ? (
                <div className="mt-3 space-y-3">
                  <div className="flex items-center gap-2 text-xs text-[#00ff88]">
                    <CheckCircle2 className="h-4 w-4" />
                    {team.name} [{team.tag}] is eligible (4/4)
                  </div>
                  <Button className="w-full" onClick={handleRegister} disabled={registering}>
                    {registering ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Swords className="h-4 w-4" />
                    )}
                    Register Team
                  </Button>
                  <p className="text-[11px] text-[#667085] text-center">
                    {scrim.requireApproval
                      ? "Requires admin approval after submission."
                      : "Auto-approved upon submission."}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#98a2b3]">
                  {scrim.status === "cancelled"
                    ? "This scrim was cancelled. Registration is closed."
                    : hasStarted || scrim.status === "ongoing"
                    ? "This scrim has already begun. Registration is closed."
                    : scrim.status !== "registration_open"
                    ? "Registration is closed for this scrim."
                    : deadlinePassed
                    ? "The registration deadline has passed."
                    : "All team slots are currently filled."}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Point Table (Only Published!) */}
        {overallPointTable ? (
          <PointTableView
            title={`${scrim.name} — Overall Standings`}
            subtitle={`Published v${overallPointTable.version} · ${formatDateTime(overallPointTable.publishedAt)}`}
            scoringMode={overallPointTable.scoringMode}
            mode="overall"
            standings={overallPointTable.standings}
          />
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <Trophy className="h-8 w-8 text-[#667085] mb-2" />
              <p className="font-display text-xl font-bold text-white">Results Awaited</p>
              <p className="text-sm text-[#98a2b3]">
                Official standings will appear here as soon as an administrator publishes match results.
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Rules */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Tournament Rules & Scoring</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#d0d5dd]">
                {scrim.rules}
              </p>

              <div className="rounded-xl border border-white/[0.08] bg-[#0a0d14] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-display text-base font-bold text-white">
                    {scrim.scoringConfigSnapshot.name}
                  </span>
                  <Badge variant={scrim.scoringMode === "custom" ? "amber" : "blue"}>
                    1 Kill = {scrim.scoringConfigSnapshot.killPointValue} pt(s)
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {scrim.scoringConfigSnapshot.placementPoints.map((p) => (
                    <div
                      key={p.rank}
                      className="rounded-lg border border-white/[0.06] bg-[#131722] p-2 text-center"
                    >
                      <p className="text-[10px] text-[#667085]">#{p.rank}</p>
                      <p className="font-display text-base font-bold text-[#00ff88]">
                        {p.points}
                      </p>
                    </div>
                  ))}
                </div>
                {(scrim.scoringConfigSnapshot.booyahBonus > 0 ||
                  scrim.scoringConfigSnapshot.survivalBonus > 0 ||
                  scrim.scoringConfigSnapshot.mvpBonus > 0) && (
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-amber-300">
                    {scrim.scoringConfigSnapshot.booyahBonus > 0 && (
                      <Badge variant="gold">Booyah Bonus: +{scrim.scoringConfigSnapshot.booyahBonus}</Badge>
                    )}
                    {scrim.scoringConfigSnapshot.survivalBonus > 0 && (
                      <Badge variant="blue">Survival Bonus: +{scrim.scoringConfigSnapshot.survivalBonus}</Badge>
                    )}
                    {scrim.scoringConfigSnapshot.mvpBonus > 0 && (
                      <Badge variant="neon">MVP Bonus: +{scrim.scoringConfigSnapshot.mvpBonus}</Badge>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Matches */}
          <Card>
            <CardHeader>
              <CardTitle>Match Schedule ({matches.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {matches.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{m.name}</p>
                    <p className="text-xs text-[#98a2b3]">
                      {m.map} · {m.scheduledTime || scrim.matchStartTime}
                    </p>
                  </div>
                  <StatusBadge status={m.resultStatus === "published" ? "published" : "scheduled"} />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Approved Participating Teams */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#00ff88]" />
              Approved Squads ({approvedTeams.length}/{scrim.maxTeamSlots})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {approvedTeams.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#98a2b3]">
                No approved teams yet. Be the first squad to lock a slot!
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {approvedTeams.map((t, idx) => (
                  <Link
                    key={t.registrationId}
                    href={`/teams/${t.teamId}`}
                    className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3 hover:border-[#00ff88]/30"
                  >
                    <span className="w-6 text-center font-mono text-xs text-[#667085]">
                      #{idx + 1}
                    </span>
                    <TeamAvatar name={t.teamName} tag={t.teamTag} logo={t.teamLogo} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{t.teamName}</p>
                      <p className="truncate text-xs text-[#98a2b3]">
                        [{t.teamTag}] · Cap: {t.captainIgn}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}

