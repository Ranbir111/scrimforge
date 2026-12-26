"use client";

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface AdminUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  freeFireIgn: string;
  freeFireUid: string;
  role: string;
  emailVerified: boolean;
  isActive: boolean;
  team: { id: string; name: string; tag: string } | null;
}

export default function AdminPlayersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(
      `/api/admin/users?search=${encodeURIComponent(search.trim())}`,
      { cache: "no-store" }
    );
    const json = await res.json();
    if (res.ok) setUsers(json.data.users || []);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const updateUser = async (userId: string, patch: Record<string, unknown>) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Update failed.");
      return;
    }
    toast.success("Player updated.");
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
        <input
          className="sf-input pl-9"
          placeholder="Search name, username, email, IGN, or UID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] bg-[#0b0e15] uppercase tracking-wider text-[#98a2b3]">
                <th className="px-4 py-3">Player</th>
                <th className="px-3 py-3">IGN / UID</th>
                <th className="px-3 py-3">Team</th>
                <th className="px-3 py-3 text-center">Role</th>
                <th className="px-3 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">{u.fullName}</p>
                    <p className="text-[#98a2b3]">@{u.username} · {u.email}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-white">{u.freeFireIgn}</p>
                    <p className="font-mono text-[#667085]">{u.freeFireUid}</p>
                  </td>
                  <td className="px-3 py-3 text-[#d0d5dd]">
                    {u.team ? `${u.team.name} [${u.team.tag}]` : "—"}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <select
                      className="rounded-md border border-white/10 bg-[#0b0e15] px-2 py-1 text-white"
                      value={u.role}
                      onChange={(e) => updateUser(u.id, { role: e.target.value })}
                    >
                      <option value="player">player</option>
                      <option value="captain">captain</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <Badge variant={u.isActive ? "neon" : "danger"}>
                      {u.isActive ? "Active" : "Suspended"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {!u.emailVerified && (
                      <Button size="sm" variant="ghost" onClick={() => updateUser(u.id, { emailVerified: true })}>
                        Verify
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant={u.isActive ? "destructive" : "secondary"}
                      onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                    >
                      {u.isActive ? "Suspend" : "Restore"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

