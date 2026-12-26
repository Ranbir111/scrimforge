"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Mail, X } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/utils";
import { useAuth } from "@/components/providers";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton, TeamAvatar } from "@/components/ui/misc";

interface InviteItem {
  id: string;
  role: string;
  status: string;
  message: string;
  expiresAt: string;
  createdAt: string;
  invitedBy: { username: string; freeFireIgn: string } | null;
  team: {
    id: string;
    name: string;
    tag: string;
    teamCode: string;
    logo: string;
    mainCount: number;
  } | null;
}

export default function InvitationsPage() {
  const { refreshAuth } = useAuth();
  const [invites, setInvites] = useState<InviteItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/invitations", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setInvites(json.data.invitations || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const respond = async (id: string, action: "accept" | "reject") => {
    const res = await fetch(`/api/invitations/${id}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Action failed.");
      return;
    }
    toast.success(
      action === "accept" ? "Welcome to the squad!" : "Invitation declined."
    );
    await refreshAuth();
    await load();
  };

  if (loading) return <Skeleton className="h-64 w-full rounded-2xl" />;

  if (invites.length === 0) {
    return (
      <EmptyState
        icon={<Mail className="h-6 w-6" />}
        title="No team invitations"
        description="When a team captain invites you by username or Free Fire UID, it will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      {invites.map((inv) => (
        <div
          key={inv.id}
          className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#10141e] p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-4">
            <TeamAvatar
              name={inv.team?.name || "Team"}
              tag={inv.team?.tag}
              logo={inv.team?.logo}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-xl font-bold text-white">
                  {inv.team?.name} [{inv.team?.tag}]
                </h3>
                <Badge variant="blue">{inv.role}</Badge>
                <StatusBadge status={inv.status} />
              </div>
              <p className="text-xs text-[#98a2b3]">
                Invited by {inv.invitedBy?.freeFireIgn} (@{inv.invitedBy?.username}) ·{" "}
                {inv.team?.mainCount ?? 0}/4 main slots · Expires {formatDateTime(inv.expiresAt)}
              </p>
              {inv.message && (
                <p className="mt-1 text-xs italic text-[#d0d5dd]">&ldquo;{inv.message}&rdquo;</p>
              )}
            </div>
          </div>

          {inv.status === "pending" && (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => respond(inv.id, "accept")}>
                <Check className="h-4 w-4" /> Accept
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => respond(inv.id, "reject")}
              >
                <X className="h-4 w-4" /> Reject
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

