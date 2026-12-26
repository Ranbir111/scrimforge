"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Crosshair, Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { loginSchema } from "@/lib/validation";
import { useAuth } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/navbar";

type LoginForm = z.infer<typeof loginSchema>;

function getSafeNext(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = getSafeNext(searchParams.get("next"));
  const { refreshAuth } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Login failed.");
        return;
      }
      await refreshAuth();
      toast.success(`Welcome back, ${json.data.user.freeFireIgn}!`);
      if (safeNext) {
        router.push(safeNext);
      } else if (json.data.user.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      toast.error("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-6 sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#00ff88]/35 bg-[#00ff88]/10 text-[#00ff88]">
              <Crosshair className="h-6 w-6" />
            </div>
            <h1 className="font-display text-3xl font-bold text-white">
              Sign In
            </h1>
            <p className="mt-1 text-sm text-[#98a2b3]">
              Access your squad, scrim registrations, and room credentials.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="sf-label" htmlFor="identifier">
                Email or Username
              </label>
              <input
                id="identifier"
                className="sf-input"
                placeholder="player@example.com or pro_sniper"
                {...register("identifier")}
              />
              {errors.identifier && (
                <p className="mt-1 text-xs text-rose-400">
                  {errors.identifier.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="sf-label" htmlFor="password">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="mb-1.5 text-xs text-[#38bdf8] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                type="password"
                className="sf-input"
                placeholder="••••••••"
                {...register("password")}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-rose-400">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              Sign In to Arena
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#98a2b3]">
            New to SCRIMFORGE?{" "}
            <Link
              href={safeNext ? `/register?next=${encodeURIComponent(safeNext)}` : "/register"}
              className="font-semibold text-[#00ff88] hover:underline"
            >
              Create Player Account
            </Link>
          </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#07080d]">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-16">
        <Suspense fallback={<div className="h-96 rounded-2xl border border-white/[0.08] bg-[#10141e]" />}>
          <LoginFormInner />
        </Suspense>
      </main>
    </div>
  );
}

