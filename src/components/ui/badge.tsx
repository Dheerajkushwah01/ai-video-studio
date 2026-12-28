import * as React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "available" | "unavailable" | "neutral" | "success" | "processing";
}

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  const variants: Record<string, string> = {
    available: "badge-available",
    unavailable: "badge-unavailable",
    neutral: "bg-border text-text-muted border border-white/5",
    success: "bg-green-900/20 text-green-400 border border-green-900/30",
    processing: "bg-amber-900/20 text-amber-400 border border-amber-900/30 animate-pulse-slow",
  };
  return (
    <span
      className={["badge inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-tighter", variants[variant], className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}