"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Save, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_PLACEMENT_POINTS, TIE_BREAKERS } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ScoringConfigItem {
  id: string;
  name: string;
  mode: "standard" | "custom";
  isGlobalDefault: boolean;
  placementPoints: Array<{ rank: number; points: number }>;
  killPointValue: number;
  booyahBonus: number;
  survivalBonus: number;
  mvpBonus: number;
  unrankedPoints: number;
  description: string;
}

export default function AdminScoringPage() {
  const [configs, setConfigs] = useState<ScoringConfigItem[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    mode: "custom" as "standard" | "custom",
    killPointValue: 2,
    booyahBonus: 0,
    survivalBonus: 0,
    mvpBonus: 0,
    unrankedPoints: 0,
    isGlobalDefault: false,
    description: "",
    placementPoints: DEFAULT_PLACEMENT_POINTS.map((p) => ({ ...p })),
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/scoring-configs", { cache: "no-store" });
    const json = await res.json();
    if (res.ok) setConfigs(json.data.configs || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveNew = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/scoring-configs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          rankedPositionsCount: form.placementPoints.length,
          customBonuses: [],
          tieBreakers: [...TIE_BREAKERS],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not save preset.");
        return;
      }
      toast.success("Scoring configuration saved! Existing scrims keep their own snapshots.");
      setShowNew(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this scoring preset?")) return;
    const res = await fetch(`/api/scoring-configs/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Cannot delete.");
      return;
    }
    toast.success("Preset deleted.");
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#98a2b3]">
          Updating presets here never modifies already-created scrims or previously published results.
        </p>
        <Button onClick={() => setShowNew((v) => !v)}>
          <Plus className="h-4 w-4" /> {showNew ? "Cancel" : "New Scoring Preset"}
        </Button>
      </div>

      {showNew && (
        <Card>
          <CardHeader>
            <CardTitle>Create Scoring Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveNew} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="lg:col-span-2">
                  <label className="sf-label">Preset Name *</label>
                  <input required className="sf-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Rush Hour Custom Points" />
                </div>
                <div>
                  <label className="sf-label">Mode</label>
                  <select className="sf-input" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as "standard" | "custom" })}>
                    <option value="standard">Standard</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div>
                  <label className="sf-label">Kill Point Value</label>
                  <input type="number" min={0} step="0.5" className="sf-input" value={form.killPointValue} onChange={(e) => setForm({ ...form, killPointValue: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="sf-label">Booyah Bonus</label>
                  <input type="number" min={0} className="sf-input" value={form.booyahBonus} onChange={(e) => setForm({ ...form, booyahBonus: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="sf-label">Survival Bonus</label>
                  <input type="number" min={0} className="sf-input" value={form.survivalBonus} onChange={(e) => setForm({ ...form, survivalBonus: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="sf-label">MVP Bonus</label>
                  <input type="number" min={0} className="sf-input" value={form.mvpBonus} onChange={(e) => setForm({ ...form, mvpBonus: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="sf-label">Unranked Pts</label>
                  <input type="number" className="sf-input" value={form.unrankedPoints} onChange={(e) => setForm({ ...form, unrankedPoints: Number(e.target.value) })} />
                </div>
              </div>

              <div>
                <label className="sf-label">Placement Points</label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {form.placementPoints.map((p, idx) => (
                    <div key={p.rank} className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0a0d14] p-2">
                      <span className="text-xs text-[#98a2b3]">#{p.rank}</span>
                      <input
                        type="number"
                        className="w-full bg-transparent text-right font-mono text-sm text-[#00ff88] outline-none"
                        value={p.points}
                        onChange={(e) => {
                          const next = [...form.placementPoints];
                          next[idx] = { ...next[idx], points: Number(e.target.value) };
                          setForm({ ...form, placementPoints: next });
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {form.mode === "standard" && (
                <label className="flex items-center gap-2 text-xs text-[#d0d5dd] cursor-pointer">
                  <input type="checkbox" checked={form.isGlobalDefault} onChange={(e) => setForm({ ...form, isGlobalDefault: e.target.checked })} />
                  Set as Global Default for new Standard scrims
                </label>
              )}

              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Preset
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {configs.map((c) => (
          <Card key={c.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#00ff88]" />
                  <CardTitle>{c.name}</CardTitle>
                </div>
                <div className="mt-1.5 flex gap-2">
                  <Badge variant={c.mode === "custom" ? "amber" : "blue"}>{c.mode}</Badge>
                  {c.isGlobalDefault && <Badge variant="neon">Global Default</Badge>}
                  <Badge variant="muted">1 Kill = {c.killPointValue} pt</Badge>
                </div>
              </div>
              {!c.isGlobalDefault && (
                <button onClick={() => handleDelete(c.id)} className="text-rose-400 hover:text-rose-300 cursor-pointer">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {c.placementPoints.map((p) => (
                  <div key={p.rank} className="rounded-lg border border-white/[0.06] bg-[#0a0d14] p-2 text-center">
                    <p className="text-[10px] text-[#667085]">#{p.rank}</p>
                    <p className="font-display text-sm font-bold text-[#00ff88]">{p.points}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

