"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Toaster } from "sonner";
import type { SafeUser } from "@/lib/auth";

export interface TeamSummary {
  id: string;
  teamCode: string;
  name: string;
  tag: string;
  logo: string;
  captainId: string;
  mainCount: number;
  subCount: number;
  isCaptain: boolean;
  eligible: boolean;
  stats: {
    matchesPlayed: number;
    scrimsPlayed: number;
    scrimsWon: number;
    booyahs: number;
    totalKills: number;
    totalPoints: number;
  };
}

interface AuthContextValue {
  user: SafeUser | null;
  team: TeamSummary | null;
  loading: boolean;
  unreadNotifications: number;
  refreshAuth: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  team: null,
  loading: true,
  unreadNotifications: 0,
  refreshAuth: async () => {},
  refreshNotifications: async () => {},
  logout: async () => {},
});

export function Providers({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [team, setTeam] = useState<TeamSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?limit=1", {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setUnreadNotifications(json.data?.unreadCount || 0);
      }
    } catch {
      // silent
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const u = json.data?.user ?? null;
        setUser(u);
        setTeam(json.data?.team ?? null);
        if (u) {
          void refreshNotifications();
        } else {
          setUnreadNotifications(0);
        }
      } else {
        setUser(null);
        setTeam(null);
      }
    } catch {
      setUser(null);
      setTeam(null);
    } finally {
      setLoading(false);
    }
  }, [refreshNotifications]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setTeam(null);
    setUnreadNotifications(0);
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  return (
    <AuthContext.Provider
      value={{
        user,
        team,
        loading,
        unreadNotifications,
        refreshAuth,
        refreshNotifications,
        logout,
      }}
    >
      {children}
      <Toaster
        position="top-right"
        theme="dark"
        richColors
        toastOptions={{
          style: {
            background: "#131722",
            border: "1px solid rgba(255,255,255,0.12)",
            color: "#f4f7fb",
          },
        }}
      />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

