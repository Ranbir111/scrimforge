import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap",
  {
    variants: {
      variant: {
        neon: "border-[#00ff88]/35 bg-[#00ff88]/10 text-[#00ff88]",
        blue: "border-[#00b4ff]/35 bg-[#00b4ff]/10 text-[#38bdf8]",
        amber: "border-amber-400/35 bg-amber-400/10 text-amber-300",
        danger: "border-rose-500/35 bg-rose-500/10 text-rose-300",
        muted: "border-white/10 bg-white/5 text-[#98a2b3]",
        gold: "border-yellow-400/40 bg-yellow-400/15 text-yellow-300",
      },
    },
    defaultVariants: {
      variant: "muted",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: BadgeProps["variant"] }> = {
    draft: { label: "Draft", variant: "muted" },
    registration_open: { label: "Open", variant: "neon" },
    registration_closed: { label: "Closed", variant: "amber" },
    upcoming: { label: "Upcoming", variant: "blue" },
    ongoing: { label: "Live", variant: "danger" },
    completed: { label: "Completed", variant: "muted" },
    cancelled: { label: "Cancelled", variant: "danger" },
    pending: { label: "Pending", variant: "amber" },
    approved: { label: "Approved", variant: "neon" },
    rejected: { label: "Rejected", variant: "danger" },
    published: { label: "Published", variant: "neon" },
    draft_results: { label: "Draft Results", variant: "amber" },
    scheduled: { label: "Scheduled", variant: "blue" },
    live: { label: "Live", variant: "danger" },
    standard: { label: "Standard Scoring", variant: "blue" },
    custom: { label: "Custom Scoring", variant: "amber" },
    accepted: { label: "Accepted", variant: "neon" },
    expired: { label: "Expired", variant: "muted" },
    active: { label: "Active", variant: "neon" },
    disbanded: { label: "Disbanded", variant: "danger" },
  };
  const cfg = map[status] ?? { label: status.replace(/_/g, " "), variant: "muted" };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

