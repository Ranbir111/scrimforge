"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { EmailVerificationBanner } from "@/components/email-verification-banner";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, loading, unreadNotifications } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07080d]">
        <Loader2 className="h-8 w-8 animate-spin text-[#00ff88]" />
      </div>
    );
  }

  const items: NavItem[] = [
    { href: "/dashboard", label: "Overview", icon: "dashboard" },
    { href: "/dashboard/profile", label: "My Profile", icon: "profile" },
    { href: "/dashboard/team", label: "My Team & Roster", icon: "team" },
    { href: "/dashboard/invitations", label: "Invitations", icon: "invitations" },
    { href: "/dashboard/scrims", label: "Available Scrims", icon: "scrims" },
    { href: "/dashboard/registrations", label: "My Registrations", icon: "registrations" },
    { href: "/dashboard/schedule", label: "Match Schedule & Rooms", icon: "schedule" },
    { href: "/point-tables", label: "Point Tables", icon: "pointTables" },
    { href: "/dashboard/performance", label: "Performance History", icon: "performance" },
    {
      href: "/dashboard/notifications",
      label: "Notifications",
      icon: "notifications",
      badge: unreadNotifications,
    },
    { href: "/dashboard/settings", label: "Settings", icon: "settings" },
  ];

  return (
    <DashboardShell title="Player Arena" accent="neon" items={items}>
      <EmailVerificationBanner />
      {children}
    </DashboardShell>
  );
}

