"use client";

import { Check, ChevronDown, Code2, Copy } from "lucide-react";
import { useState } from "react";

export default function SqlBlock({
  sql,
  title = "SQL",
  defaultOpen = true,
}: {
  sql: string | null | undefined;
  title?: string;
  defaultOpen?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!sql) return;
    try {
      await navigator.clipboard.writeText(sql);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  if (!sql) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-4 text-xs text-slate-500">
        未生成 SQL
      </div>
    );
  }

  return (
    <details
      className="group overflow-hidden rounded-xl border border-slate-800/80 bg-slate-950 text-slate-100 shadow-xs"
      open={defaultOpen}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-slate-300 select-none">
        <span className="inline-flex items-center gap-2">
          <ChevronDown
            size={13}
            className="text-slate-400 transition-transform group-open:rotate-0 group-[&:not([open])]:-rotate-90"
            aria-hidden
          />
          <Code2 size={13} className="text-blue-400" aria-hidden />
          <span>{title}</span>
        </span>
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            void copy();
          }}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-200 transition-colors hover:bg-slate-700"
        >
          {copied ? <Check size={11} className="text-emerald-400" aria-hidden /> : <Copy size={11} aria-hidden />}
          {copied ? "已复制" : "复制"}
        </button>
      </summary>
      <pre className="overflow-x-auto border-t border-slate-800/90 px-4 py-3 font-mono text-[11.5px] leading-relaxed text-emerald-300">
        <code>{sql}</code>
      </pre>
    </details>
  );
}
