"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  CalendarClock,
  ClipboardList,
  Crosshair,
  FileText,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Swords,
  Trophy,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const ICON_MAP = {
  dashboard: LayoutDashboard,
  profile: UserCheck,
  team: Users,
  invitations: Mail,
  scrims: Swords,
  registrations: ClipboardList,
  schedule: CalendarClock,
  pointTables: Trophy,
  performance: BarChart3,
  notifications: Bell,
  settings: Settings,
  scoring: SlidersHorizontal,
  rooms: KeyRound,
  announcements: Megaphone,
  audit: FileText,
  shield: ShieldCheck,
};

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICON_MAP;
  badge?: number;
}

export function DashboardShell({
  title,
  accent = "neon",
  items,
  children,
}: {
  title: string;
  accent?: "neon" | "blue";
  items: NavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
    router.refresh();
  };

  const renderNav = () => (
    <nav className="flex flex-col gap-1 px-3 py-4">
      {items.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const active =
          item.href === "/dashboard" || item.href === "/admin"
            ? pathname === item.href
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
              active
                ? accent === "blue"
                  ? "bg-[#00b4ff]/15 text-[#38bdf8] border border-[#00b4ff]/30"
                  : "bg-[#00ff88]/12 text-[#00ff88] border border-[#00ff88]/30"
                : "text-[#98a2b3] border border-transparent hover:bg-white/[0.04] hover:text-white"
            )}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </span>
            {item.badge && item.badge > 0 ? (
              <span className="rounded-full bg-[#00ff88] px-1.5 py-0.5 text-[10px] font-bold text-[#07080d]">
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#07080d]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/[0.08] bg-[#0b0e15] lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/[0.08] px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#00ff88]/40 bg-[#00ff88]/10 text-[#00ff88]">
            <Crosshair className="h-4 w-4" />
          </div>
          <Link
            href="/"
            className="font-display text-lg font-bold tracking-wider text-white"
          >
            SCRIM<span className="text-[#00ff88]">FORGE</span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNav()}</div>

        <div className="border-t border-white/[0.08] p-4 space-y-2">
          {user && (
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <p className="truncate text-sm font-semibold text-white">
                {user.freeFireIgn}
              </p>
              <p className="truncate text-xs text-[#98a2b3]">@{user.username}</p>
              <div className="mt-2 flex items-center justify-between">
                <Badge variant={user.role === "admin" ? "blue" : "neon"}>
                  {user.role}
                </Badge>
                <span className="text-[10px] text-[#667085]">
                  UID {user.freeFireUid}
                </span>
              </div>
            </div>
          )}
          <div className="flex gap-2">
            <Link
              href="/"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 py-2 text-xs font-medium text-[#98a2b3] hover:text-white"
            >
              <Home className="h-3.5 w-3.5" />
              Site
            </Link>
            <button
              onClick={handleLogout}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col border-r border-white/10 bg-[#0b0e15]">
            <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4">
              <span className="font-display text-lg font-bold text-white">
                SCRIM<span className="text-[#00ff88]">FORGE</span>
              </span>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1 text-[#98a2b3]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNav()}</div>
            <div className="border-t border-white/[0.08] p-4">
              <button
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 py-2 text-sm text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.08] bg-[#07080d]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-xl font-bold tracking-wide text-white">
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {user?.role === "admin" && pathname.startsWith("/dashboard") && (
              <Link
                href="/admin"
                className="rounded-lg border border-[#00b4ff]/30 bg-[#00b4ff]/10 px-3 py-1.5 text-xs font-semibold text-[#38bdf8] hover:bg-[#00b4ff]/20"
              >
                Admin Panel
              </Link>
            )}
            {user?.role === "admin" && pathname.startsWith("/admin") && (
              <Link
                href="/dashboard"
                className="rounded-lg border border-[#00ff88]/30 bg-[#00ff88]/10 px-3 py-1.5 text-xs font-semibold text-[#00ff88] hover:bg-[#00ff88]/20"
              >
                Player View
              </Link>
            )}
            <Link
              href="/dashboard/notifications"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#98a2b3] hover:text-white"
            >
              <Bell className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

