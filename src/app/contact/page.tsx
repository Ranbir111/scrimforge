"use client";

import { useState } from "react";
import { Loader2, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not send message.");
        return;
      }
      toast.success(json.data.message);
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch {
      toast.error("Network error.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07080d] flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#00b4ff]/35 bg-[#00b4ff]/10 text-[#38bdf8]">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold text-white">Contact Support</h1>
              <p className="text-sm text-[#98a2b3]">
                Questions about scrims, roster disputes, or hosting custom lobbies?
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="sf-label">Name</label>
                <input
                  required
                  className="sf-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <label className="sf-label">Email</label>
                <input
                  required
                  type="email"
                  className="sf-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="sf-label">Subject</label>
              <input
                required
                className="sf-input"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>
            <div>
              <label className="sf-label">Message</label>
              <textarea
                required
                rows={5}
                className="sf-input"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={sending}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send Message
            </Button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}

