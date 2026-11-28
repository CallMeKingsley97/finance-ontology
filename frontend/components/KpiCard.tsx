"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { formatCurrency, formatPct } from "@/lib/format";

const TONE_ACCENTS: Record<"default" | "blue" | "emerald" | "amber" | "rose", string> = {
  default: "bg-slate-100 text-slate-600",
  blue: "bg-blue-50 text-blue-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
};

export default function KpiCard({
  label,
  value,
  unit,
  formatted,
  changePct,
  trend,
  subtitle,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value?: number;
  unit?: string;
  formatted?: string;
  changePct?: number | null;
  trend?: string | null;
  subtitle?: string;
  icon?: LucideIcon;
  tone?: "default" | "blue" | "emerald" | "amber" | "rose";
}) {
  const display = formatted ?? (value === undefined ? "—" : formatCurrency(value));
  const showChange = changePct !== undefined && changePct !== null && Number.isFinite(changePct);
  const direction =
    trend ?? (showChange ? (changePct > 0 ? "up" : changePct < 0 ? "down" : "flat") : "flat");
  const TrendIcon = direction === "up" ? ArrowUpRight : direction === "down" ? ArrowDownRight : Minus;
  const trendBadgeClass =
    direction === "up"
      ? "border-emerald-200/80 bg-emerald-50 text-emerald-700"
      : direction === "down"
        ? "border-rose-200/80 bg-rose-50 text-rose-700"
        : "border-slate-200 bg-slate-50 text-slate-500";

  return (
    <div className="card-interactive flex flex-col justify-between p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {Icon ? (
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${TONE_ACCENTS[tone]}`}
          >
            <Icon size={14} aria-hidden />
          </span>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-baseline gap-1.5">
        <span className="tabular-nums text-xl font-bold tracking-tight text-slate-900 sm:text-[22px]">
          {display}
        </span>
        {!formatted && unit ? <span className="text-[11px] font-medium text-slate-400">{unit}</span> : null}
      </div>

      {showChange || subtitle ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {showChange ? (
            <span
              className={`tabular-nums inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${trendBadgeClass}`}
            >
              <TrendIcon size={12} aria-hidden />
              同比 {formatPct(changePct)}
            </span>
          ) : null}
          {subtitle ? <span className="text-[11px] text-slate-400">{subtitle}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
