"use client";

import Link from "next/link";
import { ExternalLink, Loader2, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/providers";
import { useResendVerification } from "@/components/email-verification-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SettingsPage() {
  const { user } = useAuth();
  const { sending, previewUrl, verifyUrl, resend } = useResendVerification();

  return (
    <div className="max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#00ff88]" /> Account & Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div>
              <p className="font-medium text-white">Account Role</p>
              <p className="text-xs text-[#98a2b3]">Managed server-side based on team captaincy or admin assignment.</p>
            </div>
            <Badge variant="neon">{user?.role}</Badge>
          </div>
          <div className="space-y-2 border-b border-white/[0.06] pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium text-white">Email Verification</p>
                <p className="text-xs text-[#98a2b3]">{user?.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={user?.emailVerified ? "neon" : "amber"}>
                  {user?.emailVerified ? "Verified" : "Pending"}
                </Badge>
                {!user?.emailVerified && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resend}
                    disabled={sending}
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Mail className="h-3.5 w-3.5" />
                    )}
                    Resend Link
                  </Button>
                )}
              </div>
            </div>
            {(previewUrl || verifyUrl) && (
              <div className="flex flex-wrap gap-3 pt-1 text-xs">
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
                    className="font-semibold text-[#00ff88] hover:underline"
                  >
                    Dev Quick-Verify Link →
                  </a>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-white">Password Reset</p>
              <p className="text-xs text-[#98a2b3]">Request a secure one-time reset token to rotate your password.</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/forgot-password">Reset Password</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
