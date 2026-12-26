"use client";

import { useState } from "react";
import { AlertTriangle, ExternalLink, Loader2, Mail, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers";
import { Button } from "@/components/ui/button";

export function useResendVerification() {
  const [sending, setSending] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [verifyUrl, setVerifyUrl] = useState<string | null>(null);

  const resend = async () => {
    setSending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not send verification email.");
        return;
      }
      if (json.data?.previewUrl) setPreviewUrl(json.data.previewUrl);
      if (json.data?.verifyUrl) setVerifyUrl(json.data.verifyUrl);
      toast.success(json.data?.message || "Verification email sent!");
    } catch {
      toast.error("Network error while sending verification email.");
    } finally {
      setSending(false);
    }
  };

  return { sending, previewUrl, verifyUrl, resend };
}

export function EmailVerificationBanner() {
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const { sending, previewUrl, verifyUrl, resend } = useResendVerification();

  if (!user || user.emailVerified || dismissed) return null;

  return (
    <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.08] px-4 py-3 text-sm text-amber-100 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <div className="space-y-1">
          <p className="font-medium">
            Please verify your email address (<span className="text-amber-200">{user.email}</span>).
          </p>
          {(previewUrl || verifyUrl) && (
            <div className="flex flex-wrap gap-3 text-xs">
              {previewUrl && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#38bdf8] hover:underline"
                >
                  Open Ethereal Email Preview <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {verifyUrl && (
                <a
                  href={verifyUrl}
                  className="inline-flex items-center gap-1 font-semibold text-[#00ff88] hover:underline"
                >
                  Dev Quick-Verify Link
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
        <Button
          size="sm"
          variant="outline"
          onClick={resend}
          disabled={sending}
          className="border-amber-400/40 text-amber-200 hover:bg-amber-400/15"
        >
          {sending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Mail className="h-3.5 w-3.5" />
          )}
          Resend Email
        </Button>
        <button
          onClick={() => setDismissed(true)}
          className="rounded-lg p-1 text-amber-200/70 hover:bg-amber-400/15 hover:text-amber-100 cursor-pointer"
          aria-label="Dismiss verification notice"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
