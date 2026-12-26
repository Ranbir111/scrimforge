"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface LogEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorName: string;
  actorRole: string;
  reason: string;
  version: number | null;
  ipAddress: string;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [entityType, setEntityType] = useState("all");

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/audit-logs?entityType=${entityType}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (res.ok) setLogs(json.data.logs || []);
  }, [entityType]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <select className="sf-input max-w-xs" value={entityType} onChange={(e) => setEntityType(e.target.value)}>
          <option value="all">All Event Types</option>
          <option value="point_table">Point Tables & Publishing</option>
          <option value="match_result">Match Result Drafts</option>
          <option value="match">Matches & Rooms</option>
          <option value="registration">Registrations</option>
          <option value="scrim">Scrims</option>
          <option value="team">Teams</option>
          <option value="user">Users</option>
          <option value="scoring_config">Scoring Configs</option>
        </select>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] bg-[#0b0e15] uppercase tracking-wider text-[#98a2b3]">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-3 py-3">Action</th>
                <th className="px-3 py-3">Actor</th>
                <th className="px-3 py-3">Reason / Version</th>
                <th className="px-4 py-3 text-right">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[#98a2b3]">
                    No audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 text-[#98a2b3] whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="blue">{l.entityType}</Badge>
                        <span className="font-semibold text-white">{l.action.replace(/_/g, " ")}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[#d0d5dd]">{l.actorName}</td>
                    <td className="px-3 py-3 text-[#98a2b3]">
                      {l.version ? <Badge variant="neon" className="mr-1.5">v{l.version}</Badge> : null}
                      {l.reason || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#667085]">{l.ipAddress}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

