"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Crown,
  Loader2,
  LogIn,
  Shield,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/utils";
import { useAuth } from "@/components/providers";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton, TeamAvatar } from "@/components/ui/misc";

interface InvitePreview {
  invite: {
    role: "main" | "substitute";
    maxUses: number;
    usesCount: number;
    remainingUses: number;
    expiresAt: string;
    usable: boolean;
    invalidReason: string | null;
  };
  team: {
    id: string;
    teamCode: string;
    name: string;
    tag: string;
    logo: string;
    description: string;
    mainCount: number;
    subCount: number;
    captain: { username: string; freeFireIgn: string } | null;
  };
}

export default function JoinTeamPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const { user, team: myTeam, loading: authLoading, refreshAuth } = useAuth();
  const [data, setData] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const token = params.token;
  const nextPath = encodeURIComponent(`/join/${token}`);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/invite-links/${token}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setErrorMsg(json.error || "Invite link not found.");
        } else {
          setData(json.data);
        }
      })
      .catch(() => setErrorMsg("Network error while loading invite."))
      .finally(() => setLoading(false));
  }, [token]);

  const handleJoin = async () => {
    setJoining(true);
    try {
      const res = await fetch(`/api/invite-links/${token}/accept`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not join team.");
        return;
      }
      await refreshAuth();
      toast.success(
        `Joined ${json.data.teamName} [${json.data.teamTag}] as ${
          json.data.role === "main" ? "Main Squad" : "Substitute"
        }!`
      );
      router.push("/dashboard/team");
      router.refresh();
    } catch {
      toast.error("Network error while joining team.");
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#07080d]">
      <Navbar />
      <main className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-4 py-16">
        {loading || authLoading ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : errorMsg || !data ? (
          <div className="w-full rounded-2xl border border-rose-500/25 bg-[#10141e] p-8 text-center">
            <AlertCircle className="mx-auto h-12 w-12 text-rose-400" />
            <h1 className="mt-4 font-display text-2xl font-bold text-white">
              Invalid Invite Link
            </h1>
            <p className="mt-2 text-sm text-[#98a2b3]">
              {errorMsg || "This invite link could not be found."}
            </p>
            <Button asChild className="mt-6" variant="outline">
              <Link href="/teams">Browse Teams</Link>
            </Button>
          </div>
        ) : (
          <div className="w-full overflow-hidden rounded-2xl border border-white/[0.1] bg-[#10141e] shadow-2xl">
            <div className="border-b border-white/[0.06] bg-gradient-to-r from-[#00ff88]/10 via-[#0e121c] to-[#00b4ff]/10 px-6 py-5 text-center">
              <Badge variant="neon" className="mb-3">
                <Shield className="h-3 w-3" /> Squad Invitation
              </Badge>
              <div className="flex justify-center">
                <TeamAvatar
                  name={data.team.name}
                  tag={data.team.tag}
                  logo={data.team.logo}
                  size="lg"
                />
              </div>
              <h1 className="mt-4 font-display text-3xl font-bold text-white">
                {data.team.name}{" "}
                <span className="text-[#00ff88]">[{data.team.tag}]</span>
              </h1>
              <p className="mt-1 text-xs font-mono text-[#38bdf8]">
                {data.team.teamCode}
              </p>
              {data.team.description && (
                <p className="mt-2 text-sm text-[#98a2b3]">
                  {data.team.description}
                </p>
              )}
            </div>

            <div className="space-y-5 p-6">
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3 text-center text-xs">
                <div>
                  <p className="text-[10px] uppercase text-[#667085]">Role</p>
                  <p className="mt-0.5 font-semibold capitalize text-[#00ff88]">
                    {data.invite.role}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[#667085]">Roster</p>
                  <p className="mt-0.5 font-semibold text-white">
                    {data.team.mainCount}/4 Main
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[#667085]">Uses Left</p>
                  <p className="mt-0.5 font-semibold text-[#38bdf8]">
                    {data.invite.remainingUses}/{data.invite.maxUses}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-[#98a2b3]">
                {data.team.captain && (
                  <p className="flex items-center gap-2">
                    <Crown className="h-3.5 w-3.5 text-amber-300" />
                    Captain:{" "}
                    <strong className="text-white">
                      {data.team.captain.freeFireIgn}
                    </strong>{" "}
                    (@{data.team.captain.username})
                  </p>
                )}
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-[#38bdf8]" />
                  Expires: {formatDateTime(data.invite.expiresAt)}
                </p>
              </div>

              {!data.invite.usable ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    {data.invite.invalidReason}
                  </div>
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/teams">Browse Other Squads</Link>
                  </Button>
                </div>
              ) : !user ? (
                <div className="space-y-2.5">
                  <p className="text-center text-xs text-[#98a2b3]">
                    Sign in or create a player account to accept this squad invite.
                  </p>
                  <Button asChild className="w-full" size="lg">
                    <Link href={`/login?next=${nextPath}`}>
                      <LogIn className="h-4 w-4" /> Sign In to Join
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/register?next=${nextPath}`}>
                      <UserPlus className="h-4 w-4" /> Create Account to Join
                    </Link>
                  </Button>
                </div>
              ) : user.role === "admin" ? (
                <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-center text-xs text-amber-200">
                  Administrator accounts cannot join player squads.
                </div>
              ) : myTeam?.id === data.team.id ? (
                <div className="space-y-3 text-center">
                  <div className="flex items-center justify-center gap-2 text-sm font-semibold text-[#00ff88]">
                    <CheckCircle2 className="h-4 w-4" /> You are already in this team
                  </div>
                  <Button asChild className="w-full">
                    <Link href="/dashboard/team">Go to My Team</Link>
                  </Button>
                </div>
              ) : myTeam ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    You already belong to{" "}
                    <strong>
                      {myTeam.name} [{myTeam.tag}]
                    </strong>
                    . Leave your current squad before joining a new team.
                  </div>
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/dashboard/team">Manage My Current Team</Link>
                  </Button>
                </div>
              ) : (
                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleJoin}
                  disabled={joining}
                >
                  {joining ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Users className="h-4 w-4" />
                  )}
                  Accept & Join {data.team.name}
                </Button>
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
