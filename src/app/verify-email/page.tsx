"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Mail, XCircle } from "lucide-react";
import { useAuth } from "@/components/providers";
import { useResendVerification } from "@/components/email-verification-banner";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/navbar";

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const { user, refreshAuth } = useAuth();
  const { sending, previewUrl, resend } = useResendVerification();
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("");
  const verifiedRef = useRef(false);

  useEffect(() => {
    if (verifiedRef.current) return;
    if (!token) {
      setState("error");
      setMessage("Verification token is missing.");
      return;
    }
    verifiedRef.current = true;

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (res.ok) {
          setState("ok");
          setMessage("Your email address has been verified.");
          await refreshAuth();
        } else {
          setState("error");
          setMessage(json.error || "Verification failed.");
        }
      })
      .catch(() => {
        setState("error");
        setMessage("Network error during verification.");
      });
  }, [token, refreshAuth]);

  return (
    <div className="flex flex-col items-center text-center">
      {state === "loading" && <Loader2 className="h-10 w-10 animate-spin text-[#00ff88]" />}
      {state === "ok" && <CheckCircle2 className="h-12 w-12 text-[#00ff88]" />}
      {state === "error" && <XCircle className="h-12 w-12 text-rose-400" />}
      <h1 className="mt-4 font-display text-2xl font-bold text-white">
        {state === "loading" ? "Verifying Email..." : state === "ok" ? "Verified!" : "Verification Failed"}
      </h1>
      <p className="mt-2 text-sm text-[#98a2b3]">{message}</p>
      {previewUrl && (
        <a
          href={previewUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 text-xs font-semibold text-[#38bdf8] hover:underline"
        >
          Open Ethereal Email Preview →
        </a>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {state === "error" && user && !user.emailVerified && (
          <Button variant="outline" onClick={resend} disabled={sending}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Resend New Link
          </Button>
        )}
        <Button asChild>
          <Link href={user ? "/dashboard" : "/login"}>
            {user ? "Go to Dashboard" : "Sign In"}
          </Link>
        </Button>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-[#07080d]">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-20">
        <div className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-8">
          <Suspense fallback={<Loader2 className="mx-auto h-8 w-8 animate-spin text-[#00ff88]" />}>
            <VerifyEmailContent />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
