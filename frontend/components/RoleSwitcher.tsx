"use client";

import { Check, ChevronDown, Eye, LineChart, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useDemoRole } from "@/lib/api";
import type { Role } from "@/lib/types";

const ROLE_OPTIONS: {
  value: Role;
  label: string;
  code: string;
  description: string;
  badgeColor: string;
  iconBg: string;
  icon: LucideIcon;
}[] = [
  {
    value: "admin",
    label: "管理员",
    code: "admin",
    description: "全部读写/认证权限，敏感列明文",
    badgeColor: "border-slate-900 bg-slate-900 text-white",
    iconBg: "bg-slate-900 text-white",
    icon: ShieldCheck,
  },
  {
    value: "analyst",
    label: "分析师",
    code: "analyst",
    description: "目录与指标草稿可编辑，部分脱敏",
    badgeColor: "border-blue-600 bg-blue-600 text-white",
    iconBg: "bg-blue-600 text-white",
    icon: LineChart,
  },
  {
    value: "viewer",
    label: "只读",
    code: "viewer",
    description: "全局只读视图，敏感字段完全掩码",
    badgeColor: "border-amber-600 bg-amber-600 text-white",
    iconBg: "bg-amber-600 text-white",
    icon: Eye,
  },
];

export default function RoleSwitcher() {
  const [role, setRole] = useDemoRole();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const current = ROLE_OPTIONS.find((option) => option.value === role) ?? ROLE_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const select = (next: Role) => {
    setRole(next);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`演示角色：${current.label}，点击切换`}
        title="角色切换仅用于演示脱敏，不是生产安全边界"
        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${current.iconBg}`}
        >
          <current.icon size={13} aria-hidden />
        </span>
        <span className="hidden sm:inline font-semibold text-slate-800">{current.label}</span>
        <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 md:inline">
          {current.code}
        </span>
        <ChevronDown
          size={13}
          aria-hidden
          className={`text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label="选择演示角色"
          className="animate-modal absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10"
        >
          <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            切换演示角色 (X-Demo-Role)
          </div>
          {ROLE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = option.value === role;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => select(option.value)}
                className={[
                  "flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                  active ? "bg-slate-100/90" : "hover:bg-slate-50",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                    active ? option.iconBg : "bg-slate-100 text-slate-600",
                  ].join(" ")}
                >
                  <Icon size={14} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    {option.label}
                    <span className="font-mono text-[10px] font-normal text-slate-400">
                      {option.code}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-tight text-slate-500">
                    {option.description}
                  </span>
                </span>
                {active ? <Check size={14} aria-hidden className="shrink-0 text-slate-900" /> : null}
              </button>
            );
          })}
          <div className="mt-1 border-t border-slate-100 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-400">
            仅用于演示脱敏与权限控制，非生产安全边界。
          </div>
        </div>
      ) : null}
    </div>
  );
}
