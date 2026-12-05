"use client";

import type { LucideIcon } from "lucide-react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-navy">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-slate-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: "default" | "success" | "danger" | "royal";
}) {
  const toneCls = {
    default: "bg-slate-100 text-slate-600",
    success: "bg-success-50 text-success",
    danger: "bg-danger-50 text-danger",
    royal: "bg-royal-50 text-royal",
  }[tone];
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        {Icon && (
          <span className={cn("rounded-lg p-1.5", toneCls)}>
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        )}
      </div>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-navy">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/** Horizontal bar with optional target marker (e.g. the pass mark). */
export function ProgressBar({
  value,
  target,
  tone,
  className,
  label,
}: {
  value: number;
  target?: number;
  tone?: "auto" | "royal" | "success" | "danger" | "slate";
  className?: string;
  label?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const resolved = tone === "auto" || tone === undefined ? (target === undefined ? "royal" : v >= target ? "success" : "danger") : tone;
  const bar = { royal: "bg-royal", success: "bg-success", danger: "bg-danger", slate: "bg-slate-400" }[resolved];
  return (
    <div
      className={cn("relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100", className)}
      role="progressbar"
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className={cn("h-full rounded-full transition-all", bar)} style={{ width: `${v}%` }} />
      {target !== undefined && (
        <div className="absolute inset-y-0 w-0.5 bg-navy/60" style={{ left: `${target}%` }} title={`Objectif ${target}%`} />
      )}
    </div>
  );
}

export function Loading({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {label}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="rounded-full bg-royal-50 p-3 text-royal">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <h3 className="font-semibold text-navy">{title}</h3>
      {children && <div className="max-w-md text-sm text-slate-600">{children}</div>}
    </div>
  );
}

export function FlkBadge({ flk }: { flk: "FLK1" | "FLK2" }) {
  return (
    <span className={cn("chip", flk === "FLK1" ? "bg-royal-50 text-royal" : "bg-violet-50 text-violet-700")}>{flk}</span>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: "easy" | "medium" | "hard" }) {
  const map = {
    easy: { label: "Facile", cls: "bg-emerald-50 text-emerald-700" },
    medium: { label: "Moyen", cls: "bg-amber-50 text-amber-700" },
    hard: { label: "Difficile", cls: "bg-rose-50 text-rose-700" },
  }[difficulty];
  return <span className={cn("chip", map.cls)}>{map.label}</span>;
}
