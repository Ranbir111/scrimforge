"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ClipboardList, X } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/misc";

interface RegRow {
  id: string;
  status: string;
  reviewNote: string;
  createdAt: string;
  rosterSnapshot: {
    teamName: string;
    teamTag: string;
    teamCode: string;
    captain: { freeFireIgn: string; freeFireUid: string };
    mainPlayers: Array<{ freeFireIgn: string; freeFireUid: string; role: string }>;
  };
  scrim: { id: string; name: string; scrimCode: string; maxTeamSlots: number } | null;
}

export default function AdminRegistrationsPage() {
  const [regs, setRegs] = useState<RegRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/registrations?status=${statusFilter}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok) setRegs(json.data.registrations || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (id: string, action: "approve" | "reject") => {
    const note =
      action === "reject"
        ? prompt("Optional rejection reason:") || ""
        : "";
    const res = await fetch(`/api/registrations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reviewNote: note }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Action failed.");
      return;
    }
    toast.success(`Registration ${action}d! Team notified.`);
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {["pending", "approved", "rejected", "cancelled", "all"].map((st) => (
          <Button
            key={st}
            size="sm"
            variant={statusFilter === st ? "secondary" : "outline"}
            onClick={() => setStatusFilter(st)}
          >
            {st.toUpperCase()}
          </Button>
        ))}
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full rounded-2xl" />
      ) : regs.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title={`No ${statusFilter} registrations`}
          description="Captain-submitted team registrations will appear here for review."
        />
      ) : (
        <div className="space-y-3">
          {regs.map((r) => (
            <div key={r.id} className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-[#38bdf8]">
                      {r.scrim?.scrimCode}
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-bold text-white">
                    {r.rosterSnapshot.teamName} [{r.rosterSnapshot.teamTag}]
                  </h3>
                  <p className="text-xs text-[#98a2b3]">
                    Scrim: <strong className="text-white">{r.scrim?.name}</strong> · Captain:{" "}
                    {r.rosterSnapshot.captain?.freeFireIgn} · Submitted {formatDateTime(r.createdAt)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.rosterSnapshot.mainPlayers.map((p) => (
                      <span
                        key={p.freeFireUid}
                        className="rounded-lg border border-white/[0.08] bg-[#0a0d14] px-2.5 py-1 text-xs text-[#d0d5dd]"
                      >
                        {p.freeFireIgn} ({p.freeFireUid})
                      </span>
                    ))}
                  </div>
                </div>

                {r.status === "pending" && (
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" onClick={() => decide(r.id, "approve")}>
                      <Check className="h-4 w-4" /> Approve
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => decide(r.id, "reject")}>
                      <X className="h-4 w-4" /> Reject
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

