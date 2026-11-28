"use client";

import { Loader2 } from "lucide-react";

export default function LoadingState({
  text = "加载中…",
  variant = "skeleton",
}: {
  text?: string;
  variant?: "skeleton" | "spinner";
}) {
  if (variant === "spinner") {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-sm text-slate-500">
        <Loader2 size={18} className="animate-spin text-blue-600" aria-hidden />
        <span>{text}</span>
      </div>
    );
  }

  return (
    <div
      aria-busy="true"
      aria-label={text}
      className="card space-y-4 p-5"
    >
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Loader2 size={14} className="animate-spin text-blue-600" aria-hidden />
        <span>{text}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
      </div>
      <div className="space-y-2.5">
        <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  );
}
