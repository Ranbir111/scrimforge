"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/navbar";

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not reset password.");
        return;
      }
      toast.success("Password updated! Please sign in.");
      router.push("/login");
    } catch {
      toast.error("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label className="sf-label" htmlFor="password">New Password</label>
        <input id="password" type="password" required className="sf-input" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <div>
        <label className="sf-label" htmlFor="confirmPassword">Confirm New Password</label>
        <input id="confirmPassword" type="password" required className="sf-input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
      </div>
      <Button type="submit" className="w-full" disabled={loading || !token}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
        Update Password
      </Button>
      {!token && (
        <p className="text-xs text-rose-400">Missing reset token in URL.</p>
      )}
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-[#07080d]">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-white">Reset Password</h1>
          <Suspense fallback={<p className="mt-4 text-sm text-[#98a2b3]">Loading...</p>}>
            <ResetPasswordForm />
          </Suspense>
          <p className="mt-6 text-center text-sm text-[#98a2b3]">
            <Link href="/login" className="text-[#38bdf8] hover:underline">Back to Login</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

