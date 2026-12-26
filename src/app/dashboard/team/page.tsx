"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Link2,
  Loader2,
  LogOut,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate, formatDateTime } from "@/lib/utils";
import { useAuth } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton, TeamAvatar } from "@/components/ui/misc";

interface Member {
  id: string;
  username: string;
  fullName: string;
  freeFireIgn: string;
  freeFireUid: string;
  profileImage: string;
}

interface InviteLinkItem {
  id: string;
  token: string;
  url: string;
  role: "main" | "substitute";
  maxUses: number;
  usesCount: number;
  isActive: boolean;
  expiresAt: string;
  createdAt: string;
}

interface MyTeamResponse {
  team: {
    id: string;
    teamCode: string;
    name: string;
    tag: string;
    logo: string;
    description: string;
    captainId: string;
    isCaptain: boolean;
    mainPlayers: Member[];
    substitutes: Member[];
    eligible: boolean;
  } | null;
  invitations: Array<{
    id: string;
    role: string;
    status: string;
    expiresAt: string;
    invitedUser: Member;
  }>;
  history: Array<{
    id: string;
    role: string;
    status: string;
    joinedAt: string;
    leftAt: string | null;
    reason: string;
    user: { username: string; freeFireIgn: string; freeFireUid: string } | null;
  }>;
}

interface SearchPlayer {
  id: string;
  username: string;
  fullName: string;
  freeFireIgn: string;
  freeFireUid: string;
  hasTeam: boolean;
  alreadyInvited: boolean;
}

export default function MyTeamPage() {
  const { user, refreshAuth } = useAuth();
  const [data, setData] = useState<MyTeamResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Create team form
  const [createForm, setCreateForm] = useState({
    name: "",
    tag: "",
    description: "",
    logo: "",
  });
  const [creating, setCreating] = useState(false);

  // Edit team form
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    tag: "",
    description: "",
    logo: "",
  });

  // Invite tabs: search vs shareable link
  const [inviteTab, setInviteTab] = useState<"search" | "link">("search");

  // Invite by search state
  const [inviteId, setInviteId] = useState("");
  const [inviteRole, setInviteRole] = useState<"main" | "substitute">("main");
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviting, setInviting] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchPlayer[]>([]);
  const [searchDone, setSearchDone] = useState(false);

  // Invite by link state
  const [inviteLinks, setInviteLinks] = useState<InviteLinkItem[]>([]);
  const [linkRole, setLinkRole] = useState<"main" | "substitute">("main");
  const [linkMaxUses, setLinkMaxUses] = useState(3);
  const [linkDays, setLinkDays] = useState(7);
  const [creatingLink, setCreatingLink] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);

  const loadInviteLinks = useCallback(async (teamId: string) => {
    try {
      const res = await fetch(`/api/teams/${teamId}/invite-links`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setInviteLinks(json.data.links || []);
      }
    } catch {
      // silent
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teams/mine", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        setData(json.data);
        if (json.data.team) {
          setEditForm({
            name: json.data.team.name,
            tag: json.data.team.tag,
            description: json.data.team.description || "",
            logo: json.data.team.logo || "",
          });
          if (json.data.team.isCaptain) {
            void loadInviteLinks(json.data.team.id);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [loadInviteLinks]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const q = inviteId.trim();
    if (q.length < 2 || !data?.team?.id) {
      setSearchResults([]);
      setSearchDone(false);
      setSearching(false);
      return;
    }
    setSearching(true);
    const t = setTimeout(() => {
      fetch(
        `/api/players/search?q=${encodeURIComponent(q)}&teamId=${data.team!.id}`,
        { cache: "no-store" }
      )
        .then((r) => r.json())
        .then((j) => {
          setSearchResults(j.data?.players || []);
          setSearchDone(true);
        })
        .catch(() => {
          setSearchResults([]);
          setSearchDone(true);
        })
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(t);
  }, [inviteId, data?.team?.id]);

  const handleLogoUpload = async (file: File, target: "create" | "edit") => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "teams");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Logo upload failed.");
        return;
      }
      if (target === "create") setCreateForm((f) => ({ ...f, logo: json.data.url }));
      else setEditForm((f) => ({ ...f, logo: json.data.url }));
      toast.success("Team logo uploaded!");
    } finally {
      setUploading(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to create team.");
        return;
      }
      toast.success("Team created! Invite 3 main players to become scrim-eligible.");
      await refreshAuth();
      await load();
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.team) return;
    const res = await fetch(`/api/teams/${data.team.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Failed to update team.");
      return;
    }
    toast.success("Team updated!");
    setEditMode(false);
    await refreshAuth();
    await load();
  };

  const handleInvite = async (identifierOverride?: string) => {
    if (!data?.team) return;
    const identifier = (identifierOverride ?? inviteId).trim();
    if (!identifier) return;
    setInviting(true);
    try {
      const res = await fetch(`/api/teams/${data.team.id}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          role: inviteRole,
          message: inviteMessage.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Invitation failed.");
        return;
      }
      toast.success(`Invitation sent to @${json.data.invitation.invitedUser.username}!`);
      setInviteId("");
      setInviteMessage("");
      setSearchResults([]);
      setSearchDone(false);
      await load();
    } finally {
      setInviting(false);
    }
  };

  const handleCancelInvite = async (invId: string) => {
    const res = await fetch(`/api/invitations/${invId}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    if (res.ok) {
      toast.success("Invitation cancelled.");
      await load();
    }
  };

  const handleGenerateLink = async () => {
    if (!data?.team) return;
    setCreatingLink(true);
    try {
      const res = await fetch(`/api/teams/${data.team.id}/invite-links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: linkRole,
          maxUses: linkMaxUses,
          expiresInDays: linkDays,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not create invite link.");
        return;
      }
      const created: InviteLinkItem = json.data.link;
      setInviteLinks((prev) => [created, ...prev]);
      try {
        await navigator.clipboard.writeText(created.url);
        setCopiedId(created.id);
        setTimeout(() => setCopiedId(null), 2000);
        toast.success("Invite link created and copied to clipboard!");
      } catch {
        toast.success("Invite link created!");
      }
    } finally {
      setCreatingLink(false);
    }
  };

  const handleCopyLink = async (item: InviteLinkItem) => {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
      toast.success("Invite link copied!");
    } catch {
      toast.error("Could not copy link. Copy it manually from the box.");
    }
  };

  const handleRevokeLink = async (linkId: string) => {
    if (!data?.team) return;
    const res = await fetch(
      `/api/teams/${data.team.id}/invite-links/${linkId}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      toast.success("Invite link revoked.");
      setInviteLinks((prev) =>
        prev.map((l) => (l.id === linkId ? { ...l, isActive: false } : l))
      );
    } else {
      const json = await res.json();
      toast.error(json.error || "Could not revoke link.");
    }
  };

  const handleRemoveMember = async (memberId: string, label: string) => {
    if (!data?.team) return;
    if (!confirm(`Remove ${label} from ${data.team.name}?`)) return;
    const res = await fetch(`/api/teams/${data.team.id}/members/${memberId}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Could not remove member.");
      return;
    }
    toast.success("Roster updated.");
    await refreshAuth();
    await load();
  };

  const handleDisband = async () => {
    if (!data?.team) return;
    if (!confirm(`Disband ${data.team.name}? All players will be freed.`)) return;
    const res = await fetch(`/api/teams/${data.team.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Team disbanded.");
      await refreshAuth();
      await load();
    }
  };

  if (loading) return <Skeleton className="h-96 w-full rounded-2xl" />;

  if (!data?.team) {
    return (
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#00ff88]" /> Create Your Free Fire Squad
          </CardTitle>
          <p className="text-sm text-[#98a2b3]">
            Creating a team makes you the designated Team Captain. Add 3 more main players (4 total) to unlock scrim registration.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateTeam} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="sf-label">Team Name *</label>
                <input
                  required
                  className="sf-input"
                  placeholder="Phoenix Esports"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="sf-label">Team Tag (2–6 chars) *</label>
                <input
                  required
                  maxLength={6}
                  className="sf-input uppercase"
                  placeholder="PHX"
                  value={createForm.tag}
                  onChange={(e) => setCreateForm({ ...createForm, tag: e.target.value.toUpperCase() })}
                />
              </div>
            </div>

            <div>
              <label className="sf-label">Team Logo URL or Upload</label>
              <div className="flex gap-2">
                <input
                  className="sf-input flex-1"
                  placeholder="https://..."
                  value={createForm.logo}
                  onChange={(e) => setCreateForm({ ...createForm, logo: e.target.value })}
                />
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 text-xs font-semibold text-white">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && void handleLogoUpload(e.target.files[0], "create")}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="sf-label">Description</label>
              <textarea
                rows={3}
                className="sf-input"
                placeholder="Tell opponents about your squad..."
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              />
            </div>

            <Button type="submit" size="lg" disabled={creating}>
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
              Create Team & Become Captain
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  const { team, invitations, history } = data;
  const activeLinks = inviteLinks.filter((l) => l.isActive);

  return (
    <div className="space-y-6">
      {/* Team Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <TeamAvatar name={team.name} tag={team.tag} logo={team.logo} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-[#38bdf8]">{team.teamCode}</span>
                  <Badge variant={team.eligible ? "neon" : "amber"}>
                    {team.eligible ? (
                      <><CheckCircle2 className="h-3 w-3" /> Scrim Eligible (4/4)</>
                    ) : (
                      <><ShieldAlert className="h-3 w-3" /> {team.mainPlayers.length}/4 Main Players</>
                    )}
                  </Badge>
                </div>
                <h2 className="mt-1 font-display text-3xl font-bold text-white">
                  {team.name} <span className="text-[#00ff88]">[{team.tag}]</span>
                </h2>
                <p className="text-sm text-[#98a2b3]">{team.description || "No team description set."}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {team.isCaptain ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => setEditMode((v) => !v)}>
                    {editMode ? "Cancel Edit" : "Edit Team"}
                  </Button>
                  <Button variant="destructive" size="sm" onClick={handleDisband}>
                    <Trash2 className="h-3.5 w-3.5" /> Disband
                  </Button>
                </>
              ) : (
                user && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleRemoveMember(user.id, "yourself")}
                  >
                    <LogOut className="h-3.5 w-3.5" /> Leave Team
                  </Button>
                )
              )}
            </div>
          </div>

          {editMode && team.isCaptain && (
            <form onSubmit={handleUpdateTeam} className="mt-6 grid gap-3 border-t border-white/[0.08] pt-5 sm:grid-cols-2">
              <div>
                <label className="sf-label">Team Name</label>
                <input className="sf-input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div>
                <label className="sf-label">Tag</label>
                <input className="sf-input uppercase" maxLength={6} value={editForm.tag} onChange={(e) => setEditForm({ ...editForm, tag: e.target.value.toUpperCase() })} />
              </div>
              <div className="sm:col-span-2">
                <label className="sf-label">Logo URL / Upload</label>
                <div className="flex gap-2">
                  <input className="sf-input flex-1" value={editForm.logo} onChange={(e) => setEditForm({ ...editForm, logo: e.target.value })} />
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 text-xs font-semibold text-white">
                    Upload
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && void handleLogoUpload(e.target.files[0], "edit")} />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="sf-label">Description</label>
                <input className="sf-input" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div>
                <Button type="submit" size="sm">Save Changes</Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Roster */}
        <Card>
          <CardHeader>
            <CardTitle>
              Main Squad ({team.mainPlayers.length}/4) & Subs ({team.substitutes.length}/2)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {team.mainPlayers.map((p) => {
              const isCap = p.id === team.captainId;
              return (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                      {isCap && <Crown className="h-4 w-4 text-amber-300" />}
                      {p.freeFireIgn}
                    </p>
                    <p className="text-xs text-[#98a2b3]">@{p.username} · UID {p.freeFireUid}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={isCap ? "gold" : "neon"}>{isCap ? "Captain" : "Main"}</Badge>
                    {team.isCaptain && !isCap && (
                      <button
                        onClick={() => handleRemoveMember(p.id, p.freeFireIgn)}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                        title="Remove member"
                      >
                        <UserMinus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {team.substitutes.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0a0d14]/60 p-3">
                <div>
                  <p className="text-sm font-semibold text-[#d0d5dd]">{p.freeFireIgn}</p>
                  <p className="text-xs text-[#667085]">@{p.username} · UID {p.freeFireUid}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="muted">Substitute</Badge>
                  {team.isCaptain && (
                    <button
                      onClick={() => handleRemoveMember(p.id, p.freeFireIgn)}
                      className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Captain Invite Panel: Search & Shareable Link */}
        {team.isCaptain && (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-[#00ff88]" /> Invite Players
                </CardTitle>
                <div className="inline-flex rounded-lg border border-white/10 bg-[#0a0d14] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setInviteTab("search")}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                      inviteTab === "search"
                        ? "bg-[#00ff88]/15 text-[#00ff88]"
                        : "text-[#98a2b3] hover:text-white"
                    }`}
                  >
                    <Search className="h-3.5 w-3.5" /> Search
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteTab("link")}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                      inviteTab === "link"
                        ? "bg-[#00b4ff]/15 text-[#38bdf8]"
                        : "text-[#98a2b3] hover:text-white"
                    }`}
                  >
                    <Link2 className="h-3.5 w-3.5" /> Invite Link
                    {activeLinks.length > 0 && (
                      <span className="rounded-full bg-[#00b4ff]/25 px-1.5 text-[10px] text-[#38bdf8]">
                        {activeLinks.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {inviteTab === "search" ? (
                <>
                  <div className="space-y-2.5">
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <div className="relative min-w-0 flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
                        <input
                          className="sf-input pl-9 pr-8"
                          placeholder="Search username, IGN, name, or UID..."
                          value={inviteId}
                          onChange={(e) => setInviteId(e.target.value)}
                        />
                        {searching && (
                          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#00ff88]" />
                        )}
                      </div>
                      <select
                        className="sf-input sm:w-36 shrink-0"
                        value={inviteRole}
                        onChange={(e) =>
                          setInviteRole(e.target.value as "main" | "substitute")
                        }
                      >
                        <option value="main">Main Squad</option>
                        <option value="substitute">Substitute</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <input
                        className="sf-input flex-1 text-xs"
                        placeholder="Optional message (e.g. Need an IGL for tonight's scrim)"
                        value={inviteMessage}
                        maxLength={240}
                        onChange={(e) => setInviteMessage(e.target.value)}
                      />
                      <Button
                        onClick={() => handleInvite()}
                        disabled={inviting || !inviteId.trim()}
                      >
                        {inviting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Invite"
                        )}
                      </Button>
                    </div>
                  </div>

                  {searchResults.length > 0 ? (
                    <div className="max-h-56 overflow-y-auto rounded-xl border border-white/10 bg-[#0a0d14] divide-y divide-white/[0.06]">
                      {searchResults.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">
                              {p.freeFireIgn}
                              <span className="ml-1.5 font-normal text-[#667085]">
                                ({p.fullName})
                              </span>
                            </p>
                            <p className="truncate text-[#98a2b3]">
                              @{p.username} · UID {p.freeFireUid}
                            </p>
                          </div>
                          {p.hasTeam ? (
                            <Badge variant="muted">In Team</Badge>
                          ) : p.alreadyInvited ? (
                            <Badge variant="amber">Invited</Badge>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={inviting}
                              onClick={() => handleInvite(p.username)}
                            >
                              Send Invite
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : searchDone && inviteId.trim().length >= 2 && !searching ? (
                    <div className="rounded-xl border border-dashed border-white/10 bg-[#0a0d14] px-4 py-3 text-center text-xs text-[#98a2b3]">
                      No players matched &ldquo;{inviteId.trim()}&rdquo;. You can also switch to{" "}
                      <button
                        type="button"
                        onClick={() => setInviteTab("link")}
                        className="font-semibold text-[#38bdf8] hover:underline cursor-pointer"
                      >
                        Invite Link
                      </button>{" "}
                      to share a join link on Discord or WhatsApp.
                    </div>
                  ) : null}

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#98a2b3]">
                      Pending Outgoing Invitations ({invitations.length})
                    </p>
                    {invitations.length === 0 ? (
                      <p className="text-xs text-[#667085]">No pending invitations.</p>
                    ) : (
                      <div className="space-y-2">
                        {invitations.map((inv) => (
                          <div
                            key={inv.id}
                            className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0a0d14] p-2.5 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-white">
                                {inv.invitedUser.freeFireIgn}
                              </span>
                              <span className="ml-2 text-[#98a2b3]">
                                @{inv.invitedUser.username}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="amber">{inv.role}</Badge>
                              <button
                                onClick={() => handleCancelInvite(inv.id)}
                                className="text-rose-400 hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-xs text-[#98a2b3]">
                    Generate a shareable link for Discord, WhatsApp, or Telegram. Anyone with the link can sign in or register and join your squad automatically.
                  </p>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="sf-label">Role</label>
                      <select
                        className="sf-input text-xs"
                        value={linkRole}
                        onChange={(e) =>
                          setLinkRole(e.target.value as "main" | "substitute")
                        }
                      >
                        <option value="main">Main Squad</option>
                        <option value="substitute">Substitute</option>
                      </select>
                    </div>
                    <div>
                      <label className="sf-label">Max Uses</label>
                      <select
                        className="sf-input text-xs"
                        value={linkMaxUses}
                        onChange={(e) => setLinkMaxUses(Number(e.target.value))}
                      >
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? "player" : "players"}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="sf-label">Expires In</label>
                      <select
                        className="sf-input text-xs"
                        value={linkDays}
                        onChange={(e) => setLinkDays(Number(e.target.value))}
                      >
                        <option value={1}>1 day</option>
                        <option value={7}>7 days</option>
                        <option value={30}>30 days</option>
                      </select>
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    variant="secondary"
                    onClick={handleGenerateLink}
                    disabled={creatingLink}
                  >
                    {creatingLink ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Link2 className="h-4 w-4" />
                    )}
                    Generate & Copy Invite Link
                  </Button>

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#98a2b3]">
                      Active & Recent Links ({inviteLinks.length})
                    </p>
                    {inviteLinks.length === 0 ? (
                      <p className="text-xs text-[#667085]">
                        No invite links generated yet.
                      </p>
                    ) : (
                      <div className="max-h-56 space-y-2 overflow-y-auto">
                        {inviteLinks.map((l) => (
                          <div
                            key={l.id}
                            className={`rounded-xl border p-3 text-xs ${
                              l.isActive
                                ? "border-white/[0.08] bg-[#0a0d14]"
                                : "border-white/[0.04] bg-[#0a0d14]/50 opacity-60"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant={l.isActive ? "neon" : "muted"}>
                                  {l.isActive ? "Active" : "Inactive"}
                                </Badge>
                                <Badge variant="blue">{l.role}</Badge>
                                <span className="text-[#98a2b3]">
                                  {l.usesCount}/{l.maxUses} used
                                </span>
                              </div>
                              {l.isActive && (
                                <button
                                  type="button"
                                  onClick={() => handleRevokeLink(l.id)}
                                  className="text-rose-400 hover:underline cursor-pointer"
                                >
                                  Revoke
                                </button>
                              )}
                            </div>
                            <div className="mt-2 flex items-center gap-2">
                              <input
                                readOnly
                                value={l.url}
                                onFocus={(e) => e.target.select()}
                                className="flex-1 truncate rounded-lg border border-white/10 bg-[#10141e] px-2.5 py-1.5 font-mono text-[11px] text-[#cbd5e1] outline-none"
                              />
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleCopyLink(l)}
                              >
                                {copiedId === l.id ? (
                                  <Check className="h-3.5 w-3.5 text-[#00ff88]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </Button>
                            </div>
                            <p className="mt-1.5 text-[10px] text-[#667085]">
                              Expires {formatDateTime(l.expiresAt)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Membership History */}
      <Card>
        <CardHeader>
          <CardTitle>Membership History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.06] uppercase tracking-wider text-[#98a2b3]">
                  <th className="py-2 pr-4">Player</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Joined</th>
                  <th className="py-2">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-4 text-white">
                      {h.user ? `${h.user.freeFireIgn} (@${h.user.username})` : "—"}
                    </td>
                    <td className="py-2.5 pr-4 capitalize text-[#d0d5dd]">{h.role}</td>
                    <td className="py-2.5 pr-4 capitalize text-[#98a2b3]">{h.status}</td>
                    <td className="py-2.5 pr-4 text-[#98a2b3]">{formatDate(h.joinedAt)}</td>
                    <td className="py-2.5 text-[#667085]">{h.reason || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
