"use client";

import { useCallback, useEffect, useState } from "react";
import { Megaphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ANNOUNCEMENT_CATEGORIES } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  category: string;
  pinned: boolean;
  published: boolean;
  publishedAt: string;
}

export default function AdminAnnouncementsPage() {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "tournament",
    pinned: false,
    published: true,
    broadcast: true,
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/announcements?limit=50", { cache: "no-store" });
    const json = await res.json();
    if (res.ok) setItems(json.data.announcements || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Failed.");
      return;
    }
    toast.success("Announcement published!");
    setForm({ title: "", content: "", category: "tournament", pinned: false, published: true, broadcast: true });
    await load();
  };

  const remove = async (id: string) => {
    await fetch(`/api/announcements/${id}`, { method: "DELETE" });
    toast.success("Deleted.");
    await load();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-[#00ff88]" /> Post Announcement
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={create} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="sf-label">Title *</label>
                <input required className="sf-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label className="sf-label">Category</label>
                <select className="sf-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {ANNOUNCEMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="sf-label">Content *</label>
              <textarea required rows={3} className="sf-input" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </div>
            <div className="flex flex-wrap gap-5 text-xs text-[#d0d5dd]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} />
                Pin to top
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.broadcast} onChange={(e) => setForm({ ...form, broadcast: e.target.checked })} />
                Send in-app notification to all players
              </label>
            </div>
            <Button type="submit">Publish Announcement</Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {items.map((a) => (
          <div key={a.id} className="flex items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#10141e] p-5">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={a.pinned ? "neon" : "muted"}>{a.category}</Badge>
                <span className="text-xs text-[#667085]">{formatDateTime(a.publishedAt)}</span>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold text-white">{a.title}</h3>
              <p className="mt-1 text-sm text-[#98a2b3]">{a.content}</p>
            </div>
            <button onClick={() => remove(a.id)} className="text-rose-400 hover:text-rose-300 cursor-pointer">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

