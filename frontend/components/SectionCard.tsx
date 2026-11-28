"use client";

import type { ReactNode } from "react";

export default function SectionCard({
  title,
  description,
  actions,
  children,
  className = "",
  badge,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  badge?: ReactNode;
}) {
  return (
    <section className={`card p-4 sm:p-5 ${className}`}>
      {title || actions || badge ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {title ? <h2 className="text-sm font-semibold tracking-tight text-slate-900">{title}</h2> : null}
              {badge}
            </div>
            {description ? (
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="no-print flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
