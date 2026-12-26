import * as React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-white/[0.06]",
        className
      )}
    />
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#00ff88]">
        {icon}
      </div>
      <h3 className="font-display text-lg font-bold text-white">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#98a2b3]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function TeamAvatar({
  name,
  tag,
  logo,
  size = "md",
}: {
  name: string;
  tag?: string;
  logo?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "sm"
      ? "h-8 w-8 text-[10px]"
      : size === "lg"
      ? "h-16 w-16 text-lg"
      : "h-10 w-10 text-xs";

  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logo}
        alt={name}
        className={cn(
          dims,
          "shrink-0 rounded-xl border border-white/15 object-cover bg-[#0b0e15]"
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        dims,
        "flex shrink-0 items-center justify-center rounded-xl border border-[#00ff88]/25 bg-gradient-to-br from-[#00ff88]/15 to-[#00b4ff]/15 font-display font-bold uppercase text-[#00ff88]"
      )}
    >
      {(tag || name).slice(0, 3)}
    </div>
  );
}

