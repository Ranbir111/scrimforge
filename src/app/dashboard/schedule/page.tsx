"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Copy, KeyRound, Lock, Unlock } from "lucide-react";
import { toast } from "sonner";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/misc";

interface ScheduleItem {
  matchId: string;
  matchNumber: number;
  name: string;
  map: string;
  scheduledDate: string | null;
  scheduledTime: string;
  status: string;
  roomReleased: boolean;
  roomReleaseAt: string | null;
  canAccessRoom: boolean;
  scrim: { id: string; name: string; scrimCode: string } | null;
}

interface RoomDetails {
  roomId: string;
  roomPassword: string;
  roomInstructions: string;
}

export default function SchedulePage() {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState<Record<string, RoomDetails>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/matches/schedule", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setItems(j.data?.schedule || []))
      .finally(() => setLoading(false));
  }, []);

  const revealRoom = async (matchId: string) => {
    setBusyId(matchId);
    try {
      const res = await fetch(`/api/matches/${matchId}/room`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to fetch room credentials.");
        return;
      }
      if (!json.data.room) {
        toast.info(json.data.message || "Room credentials not released yet.");
        return;
      }
      setRevealed((prev) => ({ ...prev, [matchId]: json.data.room }));
    } finally {
      setBusyId(null);
    }
  };

  const copy = (label: string, value: string) => {
    void navigator.clipboard.writeText(value);
    toast.success(`${label} copied!`);
  };

  if (loading) return <Skeleton className="h-72 w-full rounded-2xl" />;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<CalendarClock className="h-6 w-6" />}
        title="No approved matches yet"
        description="Once your team registration is approved by an admin, your match schedule and private room credentials will unlock here."
      />
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const room = revealed[item.matchId];
        return (
          <div key={item.matchId} className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-[#38bdf8]">{item.scrim?.scrimCode}</span>
                  <StatusBadge status={item.status} />
                  <Badge variant="muted">{item.map}</Badge>
                </div>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  {item.scrim?.name} — {item.name}
                </h3>
                <p className="text-xs text-[#98a2b3]">
                  {formatDate(item.scheduledDate)} · {item.scheduledTime || "TBD"}
                  {item.roomReleaseAt && !item.roomReleased && (
                    <span className="ml-2 text-amber-300">
                      · Room unlocks {formatDateTime(item.roomReleaseAt)}
                    </span>
                  )}
                </p>
              </div>

              <Button
                variant={item.canAccessRoom ? "default" : "outline"}
                size="sm"
                disabled={busyId === item.matchId}
                onClick={() => revealRoom(item.matchId)}
              >
                {item.canAccessRoom ? (
                  <><Unlock className="h-4 w-4" /> Reveal Room ID</>
                ) : (
                  <><Lock className="h-4 w-4" /> Check Room Status</>
                )}
              </Button>
            </div>

            {room && (
              <div className="mt-4 grid gap-3 rounded-xl border border-[#00ff88]/30 bg-[#00ff88]/[0.05] p-4 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-lg bg-[#0a0d14] px-3 py-2.5">
                  <div>
                    <p className="text-[10px] uppercase text-[#98a2b3] flex items-center gap-1">
                      <KeyRound className="h-3 w-3 text-[#00ff88]" /> Room ID
                    </p>
                    <p className="font-mono text-lg font-bold text-white">
                      {room.roomId || "Not set yet"}
                    </p>
                  </div>
                  {room.roomId && (
                    <Button variant="ghost" size="icon" onClick={() => copy("Room ID", room.roomId)}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <div className="flex items-center justify-between rounded-lg bg-[#0a0d14] px-3 py-2.5">
                  <div>
                    <p className="text-[10px] uppercase text-[#98a2b3]">Password</p>
                    <p className="font-mono text-lg font-bold text-[#00ff88]">
                      {room.roomPassword || "Not set yet"}
                    </p>
                  </div>
                  {room.roomPassword && (
                    <Button variant="ghost" size="icon" onClick={() => copy("Password", room.roomPassword)}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                {room.roomInstructions && (
                  <p className="sm:col-span-2 text-xs text-[#d0d5dd]">
                    <strong>Instructions:</strong> {room.roomInstructions}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

