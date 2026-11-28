"use client";

import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

export default function EmptyState({
  title = "暂无数据",
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-slate-200 bg-white/80 px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <Inbox size={20} aria-hidden />
      </span>
      <div className="text-sm font-semibold text-slate-800">{title}</div>
      {description ? (
        <p className="max-w-md text-xs leading-relaxed text-slate-500">{description}</p>
      ) : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
