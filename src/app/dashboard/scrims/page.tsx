"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin, Swords } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/misc";

interface ScrimItem {
  id: string;
  scrimCode: string;
  name: string;
  map: string;
  date: string;
  matchStartTime: string;
  numberOfMatches: number;
  maxTeamSlots: number;
  approvedCount: number;
  availableSlots: number;
  prizePool: number;
  status: string;
  scoringMode: string;
}

export default function DashboardScrimsPage() {
  const [scrims, setScrims] = useState<ScrimItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/scrims?status=registration_open")
      .then((r) => r.json())
      .then((j) => setScrims(j.data?.scrims || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton className="h-72 w-full rounded-2xl" />;

  if (scrims.length === 0) {
    return (
      <EmptyState
        icon={<Swords className="h-6 w-6" />}
        title="No scrims currently open for registration"
        description="Browse all scrims to check upcoming schedules and past point tables."
        action={
          <Button asChild variant="outline">
            <Link href="/scrims">View All Scrims</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {scrims.map((s) => (
        <div key={s.id} className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#10141e] p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-[#38bdf8]">{s.scrimCode}</span>
              <StatusBadge status={s.status} />
            </div>
            <h3 className="mt-2 font-display text-2xl font-bold text-white">{s.name}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant="muted"><MapPin className="h-3 w-3" /> {s.map}</Badge>
              <Badge variant={s.scoringMode === "custom" ? "amber" : "blue"}>{s.scoringMode}</Badge>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs text-[#98a2b3]">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> {formatDate(s.date)} · {s.matchStartTime}
              </span>
              <span>{s.approvedCount}/{s.maxTeamSlots} slots</span>
            </div>
            {s.prizePool > 0 && (
              <p className="mt-2 text-xs font-semibold text-amber-300">
                Prize Pool: {formatCurrency(s.prizePool)}
              </p>
            )}
          </div>
          <Button asChild className="mt-5 w-full" size="sm">
            <Link href={`/scrims/${s.id}`}>Review & Register Team</Link>
          </Button>
        </div>
      ))}
    </div>
  );
}

