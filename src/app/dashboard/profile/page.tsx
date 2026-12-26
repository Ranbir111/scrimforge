"use client";

import { useEffect, useState } from "react";
import { Loader2, Save, Upload } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ProfilePage() {
  const { user, refreshAuth } = useAuth();
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    freeFireIgn: "",
    bio: "",
    profileImage: "",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName,
        phone: user.phone,
        freeFireIgn: user.freeFireIgn,
        bio: user.bio || "",
        profileImage: user.profileImage || "",
      });
    }
  }, [user]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "profiles");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Upload failed.");
        return;
      }
      setForm((f) => ({ ...f, profileImage: json.data.url }));
      toast.success("Image uploaded!");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not update profile.");
        return;
      }
      await refreshAuth();
      toast.success("Profile saved successfully!");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Player Profile</CardTitle>
          <Badge variant={user?.emailVerified ? "neon" : "amber"}>
            {user?.emailVerified ? "Email Verified" : "Unverified Email"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="sf-label">Username (locked)</label>
              <input className="sf-input opacity-60" disabled value={user?.username || ""} />
            </div>
            <div>
              <label className="sf-label">Free Fire UID (locked)</label>
              <input className="sf-input opacity-60" disabled value={user?.freeFireUid || ""} />
            </div>
            <div>
              <label className="sf-label">Full Name</label>
              <input
                className="sf-input"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div>
              <label className="sf-label">Free Fire IGN</label>
              <input
                className="sf-input"
                required
                value={form.freeFireIgn}
                onChange={(e) => setForm({ ...form, freeFireIgn: e.target.value })}
              />
            </div>
            <div>
              <label className="sf-label">Email (locked)</label>
              <input className="sf-input opacity-60" disabled value={user?.email || ""} />
            </div>
            <div>
              <label className="sf-label">Phone Number</label>
              <input
                className="sf-input"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="sf-label">Profile Image URL or Upload</label>
            <div className="flex gap-2">
              <input
                className="sf-input flex-1"
                placeholder="https://..."
                value={form.profileImage}
                onChange={(e) => setForm({ ...form, profileImage: e.target.value })}
              />
              <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 text-xs font-semibold text-white hover:bg-white/[0.08]">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleUpload(file);
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="sf-label">Bio / Playstyle</label>
            <textarea
              rows={3}
              className="sf-input"
              placeholder="IGL, Rusher, Sniper..."
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

