"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/navbar";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resetUrl, setResetUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to send reset link.");
        return;
      }
      setSent(true);
      if (json.data?.previewUrl) setPreviewUrl(json.data.previewUrl);
      if (json.data?.resetUrl) setResetUrl(json.data.resetUrl);
      toast.success("Password reset instructions processed.");
    } catch {
      toast.error("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07080d]">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-white">
            Forgot Password
          </h1>
          <p className="mt-1 text-sm text-[#98a2b3]">
            Enter your account email to receive a secure password reset link.
          </p>

          {sent ? (
            <div className="mt-6 space-y-3 rounded-xl border border-[#00ff88]/30 bg-[#00ff88]/10 p-4 text-sm text-[#00ff88]">
              <p>
                If an account exists for <strong>{email}</strong>, a reset link has been sent. Check your inbox (or spam folder).
              </p>
              {previewUrl && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-xs font-semibold text-[#38bdf8] hover:underline"
                >
                  Open Ethereal Email Preview →
                </a>
              )}
              {resetUrl && (
                <a
                  href={resetUrl}
                  className="block text-xs font-semibold text-white hover:underline"
                >
                  Dev Quick-Reset Link →
                </a>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="sf-label" htmlFor="email">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="sf-input"
                  placeholder="player@example.com"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                Send Reset Link
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-[#98a2b3]">
            <Link href="/login" className="text-[#38bdf8] hover:underline">
              Back to Login
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

