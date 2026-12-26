"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";

const ADMIN_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview & Analytics", icon: "dashboard" },
  { href: "/admin/scrims", label: "Scrim Management", icon: "scrims" },
  { href: "/admin/registrations", label: "Registrations", icon: "registrations" },
  { href: "/admin/matches", label: "Results, Publish & Rooms", icon: "rooms" },
  { href: "/admin/scoring", label: "Scoring Engine", icon: "scoring" },
  { href: "/admin/players", label: "Player Management", icon: "profile" },
  { href: "/admin/teams", label: "Team Management", icon: "team" },
  { href: "/admin/announcements", label: "Announcements", icon: "announcements" },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: "audit" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (!user) router.replace("/login");
      else if (user.role !== "admin") router.replace("/dashboard");
    }
  }, [loading, user, router]);

  if (loading || !user || user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07080d]">
        <Loader2 className="h-8 w-8 animate-spin text-[#38bdf8]" />
      </div>
    );
  }

  return (
    <DashboardShell title="Admin Control Center" accent="blue" items={ADMIN_ITEMS}>
      {children}
    </DashboardShell>
  );
}

