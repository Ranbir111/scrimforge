"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { registerSchema } from "@/lib/validation";
import { useAuth } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/navbar";

type RegisterForm = z.input<typeof registerSchema>;

function getSafeNext(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = getSafeNext(searchParams.get("next"));
  const { refreshAuth } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { profileImage: "" },
  });

  const onSubmit = async (values: RegisterForm) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Registration failed.");
        return;
      }
      await refreshAuth();
      toast.success(
        json.data?.emailSent
          ? "Account created! Verification email sent — check your inbox."
          : "Account created! Use the banner in your dashboard to verify your email."
      );
      router.push(safeNext || "/dashboard");
      router.refresh();
    } catch {
      toast.error("Network error while creating account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-6 sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="font-display text-3xl font-bold text-white">
              Player Registration
            </h1>
            <p className="mt-1 text-sm text-[#98a2b3]">
              Register your Free Fire profile to join squads and compete in official scrims.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="sf-label" htmlFor="fullName">
                Full Name *
              </label>
              <input id="fullName" className="sf-input" placeholder="Arjun Sharma" {...register("fullName")} />
              {errors.fullName && <p className="mt-1 text-xs text-rose-400">{errors.fullName.message}</p>}
            </div>

            <div>
              <label className="sf-label" htmlFor="username">
                Username *
              </label>
              <input id="username" className="sf-input" placeholder="arjun_ff" {...register("username")} />
              {errors.username && <p className="mt-1 text-xs text-rose-400">{errors.username.message}</p>}
            </div>

            <div>
              <label className="sf-label" htmlFor="email">
                Email Address *
              </label>
              <input id="email" type="email" className="sf-input" placeholder="arjun@example.com" {...register("email")} />
              {errors.email && <p className="mt-1 text-xs text-rose-400">{errors.email.message}</p>}
            </div>

            <div>
              <label className="sf-label" htmlFor="phone">
                Phone Number *
              </label>
              <input id="phone" className="sf-input" placeholder="+977 9800000000" {...register("phone")} />
              {errors.phone && <p className="mt-1 text-xs text-rose-400">{errors.phone.message}</p>}
            </div>

            <div>
              <label className="sf-label" htmlFor="freeFireIgn">
                Free Fire IGN *
              </label>
              <input id="freeFireIgn" className="sf-input" placeholder="SFxARJUN" {...register("freeFireIgn")} />
              {errors.freeFireIgn && <p className="mt-1 text-xs text-rose-400">{errors.freeFireIgn.message}</p>}
            </div>

            <div>
              <label className="sf-label" htmlFor="freeFireUid">
                Free Fire UID *
              </label>
              <input id="freeFireUid" className="sf-input" placeholder="1234567890" {...register("freeFireUid")} />
              {errors.freeFireUid && <p className="mt-1 text-xs text-rose-400">{errors.freeFireUid.message}</p>}
            </div>

            <div>
              <label className="sf-label" htmlFor="password">
                Password *
              </label>
              <input id="password" type="password" className="sf-input" placeholder="Min 8 chars, A-z, 0-9" {...register("password")} />
              {errors.password && <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>}
            </div>

            <div>
              <label className="sf-label" htmlFor="confirmPassword">
                Confirm Password *
              </label>
              <input id="confirmPassword" type="password" className="sf-input" placeholder="Repeat password" {...register("confirmPassword")} />
              {errors.confirmPassword && <p className="mt-1 text-xs text-rose-400">{errors.confirmPassword.message}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className="sf-label" htmlFor="profileImage">
                Profile Image URL (Optional)
              </label>
              <input id="profileImage" className="sf-input" placeholder="https://..." {...register("profileImage")} />
              {errors.profileImage && <p className="mt-1 text-xs text-rose-400">{errors.profileImage.message}</p>}
            </div>

            <div className="sm:col-span-2 pt-2">
              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                Create Account & Enter Dashboard
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-[#98a2b3]">
            Already registered?{" "}
            <Link
              href={safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : "/login"}
              className="font-semibold text-[#00ff88] hover:underline"
            >
              Sign In
            </Link>
          </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-[#07080d]">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-12">
        <Suspense fallback={<div className="h-[520px] rounded-2xl border border-white/[0.08] bg-[#10141e]" />}>
          <RegisterFormInner />
        </Suspense>
      </main>
    </div>
  );
}

