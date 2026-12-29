"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_PLACEMENT_POINTS,
  FREE_FIRE_MAPS,
  SCRIM_STATUSES,
  SCRIM_STATUS_LABELS,
  TIE_BREAKERS,
  TIE_BREAKER_LABELS,
  type TieBreaker,
} from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminScrim {
  id: string;
  scrimCode: string;
  name: string;
  map: string;
  date: string;
  matchStartTime: string;
  numberOfMatches: number;
  minTeamSlots: number;
  maxTeamSlots: number;
  approvedCount: number;
  pendingCount: number;
  status: string;
  startMode?: "auto" | "manual";
  cancellationReason?: string;
  scoringMode: "standard" | "custom";
  scoringName: string;
}

export default function AdminScrimsPage() {
  const [scrims, setScrims] = useState<AdminScrim[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    description: "",
    map: "Bermuda" as (typeof FREE_FIRE_MAPS)[number],
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    registrationDeadline: new Date(Date.now() + 43200000).toISOString().slice(0, 16),
    matchStartTime: "19:00",
    numberOfMatches: 3,
    minTeamSlots: 2,
    maxTeamSlots: 12,
    entryFee: 0,
    prizePool: 100,
    rules:
      "1. No emulators, scripts, or third-party hacks.\n2. All 4 registered main players must join the custom room 10 minutes before match start.\n3. Admin decisions are final after reviewing match replays.",
    status: "registration_open" as (typeof SCRIM_STATUSES)[number],
    startMode: "auto" as "auto" | "manual",
    requireApproval: true,
    scoringMode: "standard" as "standard" | "custom",
    featured: false,
  });

  // Custom scoring editor state
  const [customName, setCustomName] = useState("Custom High-Kill Scoring");
  const [customKillVal, setCustomKillVal] = useState(2);
  const [booyahBonus, setBooyahBonus] = useState(0);
  const [survivalBonus, setSurvivalBonus] = useState(0);
  const [mvpBonus, setMvpBonus] = useState(0);
  const [unrankedPoints, setUnrankedPoints] = useState(0);
  const [placements, setPlacements] = useState(
    DEFAULT_PLACEMENT_POINTS.map((p) => ({ ...p }))
  );
  const [tieBreakers, setTieBreakers] = useState<TieBreaker[]>([...TIE_BREAKERS]);

  const load = useCallback(async () => {
    const res = await fetch("/api/scrims?limit=50", { cache: "no-store" });
    const json = await res.json();
    if (res.ok) setScrims(json.data.scrims || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        numberOfMatches: Number(form.numberOfMatches),
        minTeamSlots: Number(form.minTeamSlots),
        maxTeamSlots: Number(form.maxTeamSlots),
        entryFee: Number(form.entryFee),
        prizePool: Number(form.prizePool),
        ...(form.scoringMode === "custom"
          ? {
              scoringConfig: {
                name: customName,
                mode: "custom" as const,
                placementPoints: placements.map((p) => ({
                  rank: Number(p.rank),
                  points: Number(p.points),
                })),
                killPointValue: Number(customKillVal),
                booyahBonus: Number(booyahBonus),
                survivalBonus: Number(survivalBonus),
                mvpBonus: Number(mvpBonus),
                customBonuses: [],
                tieBreakers,
                rankedPositionsCount: placements.length,
                unrankedPoints: Number(unrankedPoints),
              },
            }
          : {}),
      };

      const res = await fetch("/api/scrims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to create scrim.");
        return;
      }
      toast.success("Scrim created with scoring snapshot & match slots!");
      setShowCreate(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/scrims/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success("Scrim status updated.");
      await load();
    }
  };

  const removeScrim = async (id: string, name: string) => {
    if (!confirm(`Delete scrim "${name}"? Only draft/cancelled scrims can be deleted.`)) return;
    const res = await fetch(`/api/scrims/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Cannot delete scrim.");
      return;
    }
    toast.success("Scrim deleted.");
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#98a2b3]">
          Create tournaments with either Standard Free Fire scoring or a Custom Scoring snapshot.
        </p>
        <Button onClick={() => setShowCreate((v) => !v)}>
          <Plus className="h-4 w-4" /> {showCreate ? "Close Form" : "Create Scrim"}
        </Button>
      </div>

      {showCreate && (
        <Card>
          <CardHeader>
            <CardTitle>Create New Free Fire Scrim</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="sf-label">Scrim Name *</label>
                  <input required className="sf-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Bermuda Night Showdown S4" />
                </div>
                <div>
                  <label className="sf-label">Map *</label>
                  <select className="sf-input" value={form.map} onChange={(e) => setForm({ ...form, map: e.target.value as typeof form.map })}>
                    {FREE_FIRE_MAPS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="sf-label">Scrim Date *</label>
                  <input required type="date" className="sf-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
                <div>
                  <label className="sf-label">Registration Deadline *</label>
                  <input required type="datetime-local" className="sf-input" value={form.registrationDeadline} onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })} />
                </div>
                <div>
                  <label className="sf-label">Start Time *</label>
                  <input required className="sf-input" value={form.matchStartTime} onChange={(e) => setForm({ ...form, matchStartTime: e.target.value })} placeholder="19:00" />
                </div>
                <div>
                  <label className="sf-label">Matches</label>
                  <input type="number" min={1} max={20} className="sf-input" value={form.numberOfMatches} onChange={(e) => setForm({ ...form, numberOfMatches: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="sf-label">Min Teams (Auto-Cancel Below)</label>
                  <input type="number" min={2} max={48} className="sf-input" value={form.minTeamSlots} onChange={(e) => setForm({ ...form, minTeamSlots: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="sf-label">Max Team Slots</label>
                  <input type="number" min={2} max={48} className="sf-input" value={form.maxTeamSlots} onChange={(e) => setForm({ ...form, maxTeamSlots: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="sf-label">Initial Status</label>
                  <select className="sf-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                    {SCRIM_STATUSES.map((s) => <option key={s} value={s}>{SCRIM_STATUS_LABELS[s]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="sf-label">Start Mode</label>
                  <select className="sf-input" value={form.startMode} onChange={(e) => setForm({ ...form, startMode: e.target.value as "auto" | "manual" })}>
                    <option value="auto">Auto Start at Scheduled Time</option>
                    <option value="manual">Manual Start (Admin)</option>
                  </select>
                </div>
                <div>
                  <label className="sf-label">Entry Fee (USD)</label>
                  <input type="number" min={0} className="sf-input" value={form.entryFee} onChange={(e) => setForm({ ...form, entryFee: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="sf-label">Prize Pool (USD)</label>
                  <input type="number" min={0} className="sf-input" value={form.prizePool} onChange={(e) => setForm({ ...form, prizePool: Number(e.target.value) })} />
                </div>
                <div className="flex items-center gap-4 pt-5 text-xs text-[#d0d5dd]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.requireApproval} onChange={(e) => setForm({ ...form, requireApproval: e.target.checked })} />
                    Require Admin Approval
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
                    Featured
                  </label>
                </div>
              </div>

              <div>
                <label className="sf-label">Description *</label>
                <textarea required rows={2} className="sf-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Competitive 12-team Free Fire Battle Royale scrim..." />
              </div>

              <div>
                <label className="sf-label">Rules *</label>
                <textarea required rows={3} className="sf-input" value={form.rules} onChange={(e) => setForm({ ...form, rules: e.target.value })} />
              </div>

              {/* SCORING MODE SELECTOR */}
              <div className="rounded-2xl border border-[#00b4ff]/25 bg-[#0a0d14] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-display text-lg font-bold text-white">Scoring Mode Snapshot</h4>
                    <p className="text-xs text-[#98a2b3]">Saved immutably with this scrim so future global changes never affect it.</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={form.scoringMode === "standard" ? "default" : "outline"}
                      onClick={() => setForm({ ...form, scoringMode: "standard" })}
                    >
                      Standard Free Fire
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={form.scoringMode === "custom" ? "secondary" : "outline"}
                      onClick={() => setForm({ ...form, scoringMode: "custom" })}
                    >
                      Custom Scoring
                    </Button>
                  </div>
                </div>

                {form.scoringMode === "custom" && (
                  <div className="space-y-4 border-t border-white/[0.08] pt-4">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <div className="lg:col-span-2">
                        <label className="sf-label">Preset Label</label>
                        <input className="sf-input" value={customName} onChange={(e) => setCustomName(e.target.value)} />
                      </div>
                      <div>
                        <label className="sf-label">Kill Pt Value</label>
                        <input type="number" min={0} step="0.5" className="sf-input" value={customKillVal} onChange={(e) => setCustomKillVal(Number(e.target.value))} />
                      </div>
                      <div>
                        <label className="sf-label">Booyah Bonus</label>
                        <input type="number" min={0} className="sf-input" value={booyahBonus} onChange={(e) => setBooyahBonus(Number(e.target.value))} />
                      </div>
                      <div>
                        <label className="sf-label">MVP Bonus</label>
                        <input type="number" min={0} className="sf-input" value={mvpBonus} onChange={(e) => setMvpBonus(Number(e.target.value))} />
                      </div>
                      <div>
                        <label className="sf-label">Survival Bonus</label>
                        <input type="number" min={0} className="sf-input" value={survivalBonus} onChange={(e) => setSurvivalBonus(Number(e.target.value))} />
                      </div>
                      <div>
                        <label className="sf-label">Unranked Pts</label>
                        <input type="number" className="sf-input" value={unrankedPoints} onChange={(e) => setUnrankedPoints(Number(e.target.value))} />
                      </div>
                    </div>

                    <div>
                      <label className="sf-label">Placement Points by Rank</label>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                        {placements.map((p, idx) => (
                          <div key={p.rank} className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#131722] p-2">
                            <span className="w-7 text-xs font-semibold text-[#98a2b3]">#{p.rank}</span>
                            <input
                              type="number"
                              className="w-full bg-transparent text-right font-mono text-sm text-[#00ff88] outline-none"
                              value={p.points}
                              onChange={(e) => {
                                const next = [...placements];
                                next[idx] = { ...next[idx], points: Number(e.target.value) };
                                setPlacements(next);
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="text-[11px] text-[#667085]">
                      Tie-breaker priority: {tieBreakers.map((t) => TIE_BREAKER_LABELS[t]).join(" → ")}
                    </p>
                    <button
                      type="button"
                      className="text-xs text-[#38bdf8] hover:underline"
                      onClick={() => setTieBreakers(["totalPoints", "kills", "booyahs", "placementPoints", "bestPlacement"])}
                    >
                      Prioritize Kills over Booyahs on ties
                    </button>
                  </div>
                )}
              </div>

              <Button type="submit" size="lg" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Scrim & Generate Matches
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Scrims Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] bg-[#0b0e15] text-[11px] uppercase tracking-wider text-[#98a2b3]">
                <th className="px-4 py-3">Scrim</th>
                <th className="px-3 py-3">Map / Date</th>
                <th className="px-3 py-3 text-center">Scoring</th>
                <th className="px-3 py-3 text-center">Slots</th>
                <th className="px-3 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {scrims.map((s) => (
                <tr key={s.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">{s.name}</p>
                    <p className="font-mono text-xs text-[#38bdf8]">{s.scrimCode} · {s.numberOfMatches} matches</p>
                  </td>
                  <td className="px-3 py-3 text-xs text-[#d0d5dd]">
                    {s.map} · {formatDate(s.date)} {s.matchStartTime}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <Badge variant={s.scoringMode === "custom" ? "amber" : "blue"}>{s.scoringMode}</Badge>
                  </td>
                  <td className="px-3 py-3 text-center text-xs">
                    <span className="font-semibold text-[#00ff88]">{s.approvedCount}</span>/{s.maxTeamSlots}
                    <span className="block text-[10px] text-[#667085]">Min {s.minTeamSlots || 2}</span>
                    {s.pendingCount > 0 && <span className="ml-1 text-amber-300">({s.pendingCount} pending)</span>}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <select
                      value={s.status}
                      onChange={(e) => changeStatus(s.id, e.target.value)}
                      className="rounded-lg border border-white/10 bg-[#0b0e15] px-2 py-1 text-xs text-white"
                    >
                      {SCRIM_STATUSES.map((st) => (
                        <option key={st} value={st}>{SCRIM_STATUS_LABELS[st]}</option>
                      ))}
                    </select>
                    <span className="mt-1 block text-[10px] uppercase text-[#667085]">
                      {s.startMode === "manual" ? "Manual Start" : "Auto Start"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <Link href={`/admin/matches?scrimId=${s.id}`} className="text-xs font-semibold text-[#00ff88] hover:underline">
                      Matches
                    </Link>
                    <Link href={`/scrims/${s.id}`} className="text-xs font-semibold text-[#38bdf8] hover:underline">
                      View
                    </Link>
                    {(s.status === "draft" || s.status === "cancelled") && (
                      <button
                        onClick={() => removeScrim(s.id, s.name)}
                        className="inline-flex align-middle text-rose-400 hover:text-rose-300 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                    <StatusBadge status={s.status} />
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

