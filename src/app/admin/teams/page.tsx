"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { TeamAvatar } from "@/components/ui/misc";

interface AdminTeam {
  id: string;
  teamCode: string;
  name: string;
  tag: string;
  logo: string;
  status: string;
  mainCount: number;
  subCount: number;
  eligible: boolean;
  captain: { username: string; freeFireIgn: string } | null;
  stats: { booyahs: number; totalKills: number; totalPoints: number };
}

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<AdminTeam[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/teams?status=all&limit=50", { cache: "no-store" });
    const json = await res.json();
    if (res.ok) setTeams(json.data.teams || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const disband = async (id: string, name: string) => {
    if (!confirm(`Disband team "${name}"?`)) return;
    const res = await fetch(`/api/teams/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Team disbanded.");
      await load();
    }
  };

  return (
    <Card>
      <CardContent className="p-0 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead>
            <tr className="border-b border-white/[0.06] bg-[#0b0e15] uppercase tracking-wider text-[#98a2b3]">
              <th className="px-4 py-3">Squad</th>
              <th className="px-3 py-3">Captain</th>
              <th className="px-3 py-3 text-center">Roster</th>
              <th className="px-3 py-3 text-center">Booyahs / Kills / Pts</th>
              <th className="px-3 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {teams.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3">
                  <Link href={`/teams/${t.id}`} className="flex items-center gap-3 hover:text-[#00ff88]">
                    <TeamAvatar name={t.name} tag={t.tag} logo={t.logo} size="sm" />
                    <div>
                      <p className="font-semibold text-white">{t.name} [{t.tag}]</p>
                      <p className="font-mono text-[#667085]">{t.teamCode}</p>
                    </div>
                  </Link>
                </td>
                <td className="px-3 py-3 text-[#d0d5dd]">
                  {t.captain ? `${t.captain.freeFireIgn} (@${t.captain.username})` : "—"}
                </td>
                <td className="px-3 py-3 text-center">
                  <Badge variant={t.eligible ? "neon" : "amber"}>
                    {t.mainCount}/4 (+{t.subCount})
                  </Badge>
                </td>
                <td className="px-3 py-3 text-center text-[#d0d5dd]">
                  {t.stats.booyahs} / {t.stats.totalKills} /{" "}
                  <strong className="text-[#00ff88]">{t.stats.totalPoints}</strong>
                </td>
                <td className="px-3 py-3 text-center">
                  <StatusBadge status={t.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  {t.status === "active" && (
                    <button
                      onClick={() => disband(t.id, t.name)}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      title="Disband team"
                    >
                      <Trash2 className="h-4 w-4 inline" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

