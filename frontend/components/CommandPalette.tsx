"use client";

import {
  ArrowRight,
  BookOpen,
  Database,
  Eye,
  FileText,
  Gauge,
  LayoutDashboard,
  LineChart,
  MessageSquare,
  Network,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Table2,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { useDemoRole } from "@/lib/api";
import type { Role } from "@/lib/types";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  keywords: string;
  icon: LucideIcon;
  action: () => void;
}

export default function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [role, setRole] = useDemoRole();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const items: CommandItem[] = useMemo(() => {
    const go = (href: string) => {
      onClose();
      router.push(href);
    };
    const switchRole = (next: Role) => {
      setRole(next);
      onClose();
    };
    return [
      {
        id: "nav-dashboard",
        group: "页面导航",
        label: "经营仪表盘",
        hint: "核心财务 KPI、12 期趋势与勾稽状态",
        keywords: "dashboard 仪表盘 kpi 首页",
        icon: LayoutDashboard,
        action: () => go("/"),
      },
      {
        id: "nav-sources",
        group: "页面导航",
        label: "数据源管理",
        hint: "SQLite 业务库播种与 PostgreSQL/MySQL/CSV/Excel 接入",
        keywords: "sources 数据源 播种 sqlite postgres mysql",
        icon: Database,
        action: () => go("/sources"),
      },
      {
        id: "nav-metadata",
        group: "页面导航",
        label: "元数据浏览器",
        hint: "业务表列结构、主外键、索引与脱敏样本",
        keywords: "metadata 元数据 表结构 样本",
        icon: Table2,
        action: () => go("/metadata"),
      },
      {
        id: "nav-governance",
        group: "页面导航",
        label: "数据治理工作台",
        hint: "同步监控、元数据目录认领与质量规则",
        keywords: "governance 治理 同步 质量 目录",
        icon: ShieldCheck,
        action: () => go("/governance"),
      },
      {
        id: "nav-metrics",
        group: "页面导航",
        label: "指标注册表",
        hint: "财务指标口径、版本生命周期、用例与别名",
        keywords: "metrics 指标 口径 认证 版本",
        icon: Gauge,
        action: () => go("/metrics"),
      },
      {
        id: "nav-knowledge",
        group: "页面导航",
        label: "行业知识库",
        hint: "会计准则、业财融合规则与来源追溯",
        keywords: "knowledge 知识 准则",
        icon: BookOpen,
        action: () => go("/knowledge"),
      },
      {
        id: "nav-ontology",
        group: "页面导航",
        label: "财务本体中心",
        hint: "术语词典、交互式语义关系图谱与 SQL 属性",
        keywords: "ontology 本体 图谱 术语 关系",
        icon: Network,
        action: () => go("/ontology"),
      },
      {
        id: "nav-query",
        group: "页面导航",
        label: "自然语言问数",
        hint: "中文财务问答、SQL 生成与可信溯源",
        keywords: "query 问数 nl2sql 对话",
        icon: MessageSquare,
        action: () => go("/query"),
      },
      {
        id: "nav-reports",
        group: "页面导航",
        label: "财务报告中心",
        hint: "专项分析报告、三表月度报表包与 Excel 导出",
        keywords: "reports 报告 报表包 excel 打印",
        icon: FileText,
        action: () => go("/reports"),
      },
      {
        id: "nav-security",
        group: "页面导航",
        label: "安全与脱敏",
        hint: "角色矩阵、敏感列脱敏预览与查询审计日志",
        keywords: "security 安全 脱敏 审计",
        icon: Shield,
        action: () => go("/security"),
      },
      {
        id: "ask-revenue",
        group: "快捷问数",
        label: "问数：2026年10月营业收入同比",
        hint: "直达智能问数并执行示例问题",
        keywords: "ask 营业收入 同比",
        icon: Sparkles,
        action: () => go(`/query?q=${encodeURIComponent("2026年10月营业收入同比")}`),
      },
      {
        id: "ask-profit",
        group: "快捷问数",
        label: "问数：近 6 个月收入趋势",
        hint: "查看近半年营收走势与 SQL 溯源",
        keywords: "ask 趋势 收入",
        icon: Sparkles,
        action: () => go(`/query?q=${encodeURIComponent("近 6 个月收入趋势")}`),
      },
      {
        id: "role-admin",
        group: "演示角色切换",
        label: `切换角色：管理员 (admin)${role === "admin" ? " · 当前" : ""}`,
        hint: "完整管理权限，敏感字段显示原值",
        keywords: "role admin 管理员",
        icon: ShieldCheck,
        action: () => switchRole("admin"),
      },
      {
        id: "role-analyst",
        group: "演示角色切换",
        label: `切换角色：分析师 (analyst)${role === "analyst" ? " · 当前" : ""}`,
        hint: "可编辑目录/指标，敏感字段部分掩码",
        keywords: "role analyst 分析师",
        icon: LineChart,
        action: () => switchRole("analyst"),
      },
      {
        id: "role-viewer",
        group: "演示角色切换",
        label: `切换角色：只读访客 (viewer)${role === "viewer" ? " · 当前" : ""}`,
        hint: "只读视图，敏感字段全部掩码",
        keywords: "role viewer 只读",
        icon: Eye,
        action: () => switchRole("viewer"),
      },
    ];
  }, [onClose, role, router, setRole]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) =>
          filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0,
        );
      } else if (event.key === "Enter" && filtered[activeIndex]) {
        event.preventDefault();
        filtered[activeIndex].action();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-[12vh] backdrop-blur-[2px]"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="全局命令面板"
        onClick={(event) => event.stopPropagation()}
        className="animate-modal w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3">
          <Search size={16} className="shrink-0 text-slate-400" aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索页面、指标工作台、切换角色或快速问数…"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="关闭命令面板"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">未找到匹配的页面或命令</div>
          ) : (
            <div className="space-y-1">
              {filtered.map((item, index) => {
                const Icon = item.icon;
                const active = index === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={item.action}
                    className={[
                      "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                      active ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600",
                      ].join(" ")}
                    >
                      <Icon size={15} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-xs font-semibold">
                        <span className="truncate">{item.label}</span>
                        <span
                          className={[
                            "rounded px-1.5 py-0.5 text-[10px] font-normal",
                            active ? "bg-white/15 text-slate-200" : "bg-slate-100 text-slate-500",
                          ].join(" ")}
                        >
                          {item.group}
                        </span>
                      </span>
                      <span
                        className={[
                          "mt-0.5 block truncate text-[11px]",
                          active ? "text-slate-300" : "text-slate-500",
                        ].join(" ")}
                      >
                        {item.hint}
                      </span>
                    </span>
                    <ArrowRight
                      size={14}
                      className={active ? "shrink-0 text-white" : "shrink-0 text-slate-300"}
                      aria-hidden
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-400">
          <span>↑↓ 选择 · Enter 跳转 · ESC 关闭</span>
          <span>快捷键 ⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
