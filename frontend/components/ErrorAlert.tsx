"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

export default function ErrorAlert({
  message,
  details,
  onRetry,
}: {
  message: string;
  details?: unknown;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-200/90 bg-rose-50/90 p-4 text-sm text-rose-800 shadow-2xs"
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
          <AlertTriangle size={15} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-rose-900">操作未能完成</div>
          <div className="mt-1 break-words text-xs leading-relaxed text-rose-700">{message}</div>
          {details ? (
            <pre className="mt-2 max-h-32 overflow-auto rounded-lg border border-rose-200/70 bg-white/80 p-2.5 font-mono text-[11px] text-rose-700">
              {typeof details === "string" ? details : JSON.stringify(details, null, 2)}
            </pre>
          ) : null}
        </div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
          >
            <RefreshCw size={12} aria-hidden />
            重试
          </button>
        ) : null}
      </div>
    </div>
  );
}
