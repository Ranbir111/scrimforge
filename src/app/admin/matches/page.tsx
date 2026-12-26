"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, KeyRound, Loader2, Save, Send } from "lucide-react";
import { toast } from "sonner";
import {
  buildMatchStandings,
  calculateMatchResultPoints,
  normalizeScoringConfig,
  type ScoringConfigSnapshot,
  type TeamSummaryMeta,
} from "@/lib/scoring";
import { formatDateTime } from "@/lib/utils";
import { PointTableView } from "@/components/point-table-view";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/misc";

interface ScrimOpt {
  id: string;
  name: string;
  scrimCode: string;
}

interface MatchOpt {
  id: string;
  matchNumber: number;
  name: string;
  map: string;
  resultStatus: string;
  currentVersion: number;
  roomReleased: boolean;
}

interface RowState {
  teamId: string;
  teamName: string;
  teamTag: string;
  teamLogo: string;
  teamCode: string;
  participationStatus: "played" | "absent" | "disqualified";
  placement: string;
  kills: string;
  applySurvivalBonus: boolean;
  applyMvpBonus: boolean;
  bonusPoints: string;
  deductionPoints: string;
  customAdjustmentNote: string;
}

function AdminMatchesContent() {
  const params = useSearchParams();
  const [scrims, setScrims] = useState<ScrimOpt[]>([]);
  const [scrimId, setScrimId] = useState(params.get("scrimId") || "");
  const [matches, setMatches] = useState<MatchOpt[]>([]);
  const [matchId, setMatchId] = useState("");
  const [scoringConfig, setScoringConfig] = useState<ScoringConfigSnapshot | null>(null);
  const [rows, setRows] = useState<RowState[]>([]);
  const [matchMeta, setMatchMeta] = useState<{ resultStatus: string; currentVersion: number; publishedAt: string | null } | null>(null);
  const [versions, setVersions] = useState<Array<{ version: number; status: string; publishedAt: string; correctionReason: string }>>([]);
  const [correctionReason, setCorrectionReason] = useState("");
  const [saving, setSaving] = useState(false);

  // Room state
  const [roomForm, setRoomForm] = useState({
    roomId: "",
    roomPassword: "",
    roomInstructions: "",
    roomReleaseAt: "",
    roomReleased: false,
  });
  const [savingRoom, setSavingRoom] = useState(false);

  useEffect(() => {
    fetch("/api/scrims?limit=50", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const list = j.data?.scrims || [];
        setScrims(list);
        if (!scrimId && list[0]?.id) setScrimId(list[0].id);
      });
  }, [scrimId]);

  useEffect(() => {
    if (!scrimId) return;
    fetch(`/api/scrims/${scrimId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const list = j.data?.matches || [];
        setMatches(list);
        if (list[0]?.id) setMatchId(list[0].id);
        else setMatchId("");
      });
  }, [scrimId]);

  const loadMatch = useCallback(async (mid: string) => {
    if (!mid) return;
    const [resRes, roomRes] = await Promise.all([
      fetch(`/api/matches/${mid}/results`, { cache: "no-store" }),
      fetch(`/api/matches/${mid}/room`, { cache: "no-store" }),
    ]);

    if (resRes.ok) {
      const json = await resRes.json();
      const cfg = normalizeScoringConfig(json.data.scrim.scoringConfigSnapshot);
      setScoringConfig(cfg);
      setMatchMeta(json.data.match);
      setVersions(json.data.versions || []);
      const existingMap = new Map<string, Record<string, unknown>>(
        (json.data.results || []).map((r: { teamId: string }) => [r.teamId, r])
      );

      setRows(
        (json.data.approvedTeams || []).map((t: { teamId: string; teamName: string; teamTag: string; teamLogo: string; teamCode: string }) => {
          const ex = existingMap.get(t.teamId) as {
            participationStatus?: "played" | "absent" | "disqualified";
            placement?: number | null;
            kills?: number;
            applySurvivalBonus?: boolean;
            applyMvpBonus?: boolean;
            bonusPoints?: number;
            deductionPoints?: number;
            customAdjustmentNote?: string;
          } | undefined;

          return {
            teamId: t.teamId,
            teamName: t.teamName,
            teamTag: t.teamTag,
            teamLogo: t.teamLogo || "",
            teamCode: t.teamCode,
            participationStatus: ex?.participationStatus || "played",
            placement: ex?.placement !== null && ex?.placement !== undefined ? String(ex.placement) : "",
            kills: String(ex?.kills ?? 0),
            applySurvivalBonus: Boolean(ex?.applySurvivalBonus),
            applyMvpBonus: Boolean(ex?.applyMvpBonus),
            bonusPoints: String(ex?.bonusPoints ?? 0),
            deductionPoints: String(ex?.deductionPoints ?? 0),
            customAdjustmentNote: ex?.customAdjustmentNote || "",
          };
        })
      );
    }

    if (roomRes.ok) {
      const rj = await roomRes.json();
      const room = rj.data?.room;
      setRoomForm({
        roomId: room?.roomId || "",
        roomPassword: room?.roomPassword || "",
        roomInstructions: room?.roomInstructions || "",
        roomReleaseAt: rj.data?.roomReleaseAt ? new Date(rj.data.roomReleaseAt).toISOString().slice(0, 16) : "",
        roomReleased: Boolean(rj.data?.released),
      });
    }
  }, []);

  useEffect(() => {
    void loadMatch(matchId);
  }, [matchId, loadMatch]);

  // Live automatic point preview
  const previewStandings = useMemo(() => {
    if (!scoringConfig || rows.length === 0) return [];
    const teamMetaMap = new Map<string, TeamSummaryMeta>();
    const computed = rows.map((r) => {
      teamMetaMap.set(r.teamId, {
        teamId: r.teamId,
        teamName: r.teamName,
        teamTag: r.teamTag,
        teamLogo: r.teamLogo,
        teamCode: r.teamCode,
      });
      return calculateMatchResultPoints(
        {
          teamId: r.teamId,
          participationStatus: r.participationStatus,
          placement: r.placement === "" ? null : Number(r.placement),
          kills: Number(r.kills) || 0,
          applySurvivalBonus: r.applySurvivalBonus,
          applyMvpBonus: r.applyMvpBonus,
          bonusPoints: Number(r.bonusPoints) || 0,
          deductionPoints: Number(r.deductionPoints) || 0,
          customAdjustmentNote: r.customAdjustmentNote,
        },
        scoringConfig
      );
    });
    return buildMatchStandings(computed, teamMetaMap, scoringConfig.tieBreakers);
  }, [rows, scoringConfig]);

  const updateRow = (idx: number, patch: Partial<RowState>) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const submitResults = async (action: "draft" | "publish") => {
    if (!matchId) return;
    const isAlreadyPublished = matchMeta?.resultStatus === "published";
    if (action === "publish" && isAlreadyPublished) {
      if (correctionReason.trim().length < 5) {
        toast.error("Provide a correction reason (5+ characters) before updating published results.");
        return;
      }
      if (!confirm("Confirm correction of ALREADY PUBLISHED results? A new version will be saved and affected teams will be notified.")) {
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        action,
        correctionReason: correctionReason.trim(),
        results: rows.map((r) => ({
          teamId: r.teamId,
          participationStatus: r.participationStatus,
          placement: r.participationStatus === "played" && r.placement !== "" ? Number(r.placement) : null,
          kills: Number(r.kills) || 0,
          applySurvivalBonus: r.applySurvivalBonus,
          applyMvpBonus: r.applyMvpBonus,
          bonusPoints: Number(r.bonusPoints) || 0,
          deductionPoints: Number(r.deductionPoints) || 0,
          customAdjustmentNote: r.customAdjustmentNote,
        })),
      };

      const res = await fetch(`/api/matches/${matchId}/results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to save results.");
        return;
      }

      toast.success(
        action === "draft"
          ? "Draft saved! Public standings were NOT modified."
          : `Results published (v${json.data.version})! Overall leaderboard updated & teams notified.`
      );
      setCorrectionReason("");
      await loadMatch(matchId);
    } finally {
      setSaving(false);
    }
  };

  const saveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchId) return;
    setSavingRoom(true);
    try {
      const res = await fetch(`/api/matches/${matchId}/room`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...roomForm,
          roomReleaseAt: roomForm.roomReleaseAt || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to save room credentials.");
        return;
      }
      toast.success(
        roomForm.roomReleased
          ? "Room credentials saved and released to approved teams!"
          : "Room credentials saved securely."
      );
    } finally {
      setSavingRoom(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Selector Bar */}
      <div className="grid gap-3 rounded-2xl border border-white/[0.08] bg-[#10141e] p-4 sm:grid-cols-2">
        <div>
          <label className="sf-label">Select Scrim</label>
          <select className="sf-input" value={scrimId} onChange={(e) => setScrimId(e.target.value)}>
            {scrims.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.scrimCode})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="sf-label">Select Match / Round</label>
          <select className="sf-input" value={matchId} onChange={(e) => setMatchId(e.target.value)}>
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.map} ({m.resultStatus.toUpperCase()})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Private Room Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#38bdf8]" /> Private Room Credentials
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveRoom} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="sf-label">Room ID</label>
              <input required className="sf-input font-mono" value={roomForm.roomId} onChange={(e) => setRoomForm({ ...roomForm, roomId: e.target.value })} placeholder="98765432" />
            </div>
            <div>
              <label className="sf-label">Room Password</label>
              <input required className="sf-input font-mono" value={roomForm.roomPassword} onChange={(e) => setRoomForm({ ...roomForm, roomPassword: e.target.value })} placeholder="FF2026" />
            </div>
            <div>
              <label className="sf-label">Auto Release Time (optional)</label>
              <input type="datetime-local" className="sf-input" value={roomForm.roomReleaseAt} onChange={(e) => setRoomForm({ ...roomForm, roomReleaseAt: e.target.value })} />
            </div>
            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center gap-2 text-xs text-[#d0d5dd] cursor-pointer">
                <input type="checkbox" checked={roomForm.roomReleased} onChange={(e) => setRoomForm({ ...roomForm, roomReleased: e.target.checked })} />
                Release Now to Approved Teams
              </label>
              <Button type="submit" size="sm" variant="secondary" disabled={savingRoom}>
                {savingRoom && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Room
              </Button>
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="sf-label">Lobby Instructions</label>
              <input className="sf-input" value={roomForm.roomInstructions} onChange={(e) => setRoomForm({ ...roomForm, roomInstructions: e.target.value })} placeholder="Join your assigned slot number 10 minutes early." />
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Match Result Entry */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              Match Result Sheet
              {matchMeta && <StatusBadge status={matchMeta.resultStatus === "published" ? "published" : "draft"} />}
            </CardTitle>
            {scoringConfig && (
              <p className="text-xs text-[#98a2b3]">
                Scoring Snapshot: <strong className="text-white">{scoringConfig.name}</strong> ({scoringConfig.mode.toUpperCase()}) · 1 Kill = {scoringConfig.killPointValue} pt(s)
              </p>
            )}
          </div>
          {matchMeta?.resultStatus === "published" && (
            <Badge variant="amber">
              <AlertTriangle className="h-3 w-3" /> Version v{matchMeta.currentVersion} Live
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-5">
          {rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#98a2b3]">
              No approved teams exist for this scrim yet. Approve registrations first.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.06] uppercase tracking-wider text-[#98a2b3]">
                      <th className="py-2 pr-3">Approved Team</th>
                      <th className="py-2 px-2">Status</th>
                      <th className="py-2 px-2 w-24">Placement</th>
                      <th className="py-2 px-2 w-20">Kills</th>
                      <th className="py-2 px-2 w-20">Bonus</th>
                      <th className="py-2 px-2 w-20">Deduct</th>
                      <th className="py-2 px-2">Flags</th>
                      <th className="py-2 pl-2">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {rows.map((r, idx) => (
                      <tr key={r.teamId}>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-white">{r.teamName}</p>
                          <p className="text-[#667085]">[{r.teamTag}]</p>
                        </td>
                        <td className="py-2 px-2">
                          <select
                            className="rounded-md border border-white/10 bg-[#0b0e15] px-2 py-1 text-white"
                            value={r.participationStatus}
                            onChange={(e) => updateRow(idx, { participationStatus: e.target.value as RowState["participationStatus"] })}
                          >
                            <option value="played">Played</option>
                            <option value="absent">Absent</option>
                            <option value="disqualified">DQ</option>
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min={1}
                            disabled={r.participationStatus !== "played"}
                            className="sf-input py-1.5 text-xs"
                            value={r.placement}
                            onChange={(e) => updateRow(idx, { placement: e.target.value })}
                            placeholder="#"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min={0}
                            disabled={r.participationStatus !== "played"}
                            className="sf-input py-1.5 text-xs"
                            value={r.kills}
                            onChange={(e) => updateRow(idx, { kills: e.target.value })}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min={0}
                            className="sf-input py-1.5 text-xs"
                            value={r.bonusPoints}
                            onChange={(e) => updateRow(idx, { bonusPoints: e.target.value })}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min={0}
                            className="sf-input py-1.5 text-xs"
                            value={r.deductionPoints}
                            onChange={(e) => updateRow(idx, { deductionPoints: e.target.value })}
                          />
                        </td>
                        <td className="py-2 px-2 whitespace-nowrap space-x-2">
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input type="checkbox" checked={r.applySurvivalBonus} onChange={(e) => updateRow(idx, { applySurvivalBonus: e.target.checked })} />
                            Surv
                          </label>
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input type="checkbox" checked={r.applyMvpBonus} onChange={(e) => updateRow(idx, { applyMvpBonus: e.target.checked })} />
                            MVP
                          </label>
                        </td>
                        <td className="py-2 pl-2">
                          <input
                            className="sf-input py-1.5 text-xs"
                            placeholder="Optional note"
                            value={r.customAdjustmentNote}
                            onChange={(e) => updateRow(idx, { customAdjustmentNote: e.target.value })}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {matchMeta?.resultStatus === "published" && (
                <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4">
                  <label className="sf-label text-amber-200">
                    Correction Reason (Required to Edit Published Results)
                  </label>
                  <input
                    className="sf-input"
                    placeholder="e.g., Adjusted kill count for Team Phoenix after replay review"
                    value={correctionReason}
                    onChange={(e) => setCorrectionReason(e.target.value)}
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => submitResults("draft")} disabled={saving}>
                  <Save className="h-4 w-4" /> Save as Draft
                </Button>
                <Button onClick={() => submitResults("publish")} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {matchMeta?.resultStatus === "published" ? "Confirm & Publish Correction" : "Publish Results"}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Live Preview Point Table */}
      {previewStandings.length > 0 && scoringConfig && (
        <PointTableView
          title="Live Point Table Preview (Not Saved Yet)"
          subtitle="Calculated automatically using this scrim's immutable scoring rules."
          scoringMode={scoringConfig.mode}
          mode="match"
          standings={previewStandings}
          showExports={false}
          searchable={false}
        />
      )}

      {/* Version History */}
      {versions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[#00ff88]" /> Published Version History
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {versions.map((v) => (
              <div key={v.version} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0a0d14] px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <Badge variant={v.status === "published" ? "neon" : "muted"}>v{v.version} · {v.status}</Badge>
                  <span className="text-[#d0d5dd]">{v.correctionReason || "Initial publication"}</span>
                </div>
                <span className="text-[#667085]">{formatDateTime(v.publishedAt)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function AdminMatchesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AdminMatchesContent />
    </Suspense>
  );
}

