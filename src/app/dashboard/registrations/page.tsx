"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { formatDate, formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/misc";

interface RegItem {
  id: string;
  status: string;
  reviewNote: string;
  createdAt: string;
  rosterSnapshot: {
    teamName: string;
    teamTag: string;
    mainPlayers: Array<{ freeFireIgn: string; freeFireUid: string }>;
  };
  scrim: {
    id: string;
    name: string;
    scrimCode: string;
    map: string;
    date: string;
    matchStartTime: string;
    status: string;
  } | null;
}

export default function MyRegistrationsPage() {
  const [regs, setRegs] = useState<RegItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/registrations/mine")
      .then((r) => r.json())
      .then((j) => setRegs(j.data?.registrations || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton className="h-72 w-full rounded-2xl" />;

  if (regs.length === 0) {
    return (
      <EmptyState
        icon={<ClipboardList className="h-6 w-6" />}
        title="No registrations yet"
        description="Once your team captain registers your 4-player squad for a scrim, it will appear here with its locked roster snapshot."
        action={<Button asChild><Link href="/dashboard/scrims">Explore Open Scrims</Link></Button>}
      />
    );
  }

  return (
    <div className="space-y-4">
      {regs.map((r) => (
        <div key={r.id} className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-[#38bdf8]">{r.scrim?.scrimCode}</span>
                <StatusBadge status={r.status} />
              </div>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">
                {r.scrim?.name}
              </h3>
              <p className="text-xs text-[#98a2b3]">
                {r.scrim?.map} · {formatDate(r.scrim?.date)} {r.scrim?.matchStartTime} · Submitted {formatDateTime(r.createdAt)}
              </p>
              {r.reviewNote && (
                <p className="mt-1.5 text-xs text-amber-200">Admin Note: {r.reviewNote}</p>
              )}
            </div>
            {r.scrim && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/scrims/${r.scrim.id}`}>View Scrim</Link>
              </Button>
            )}
          </div>

          <div className="mt-4 border-t border-white/[0.06] pt-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Locked Roster Snapshot ({r.rosterSnapshot.teamName} [{r.rosterSnapshot.teamTag}])
            </p>
            <div className="flex flex-wrap gap-2">
              {r.rosterSnapshot.mainPlayers.map((p) => (
                <span
                  key={p.freeFireUid}
                  className="rounded-lg border border-white/[0.08] bg-[#0a0d14] px-2.5 py-1 text-xs text-[#d0d5dd]"
                >
                  {p.freeFireIgn} <span className="text-[#667085]">({p.freeFireUid})</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

