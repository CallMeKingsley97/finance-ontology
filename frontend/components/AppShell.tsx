"use client";

import {
  Activity,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Command,
  Database,
  FileText,
  Gauge,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Network,
  Search,
  Shield,
  ShieldCheck,
  Table2,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { errorMessage, health } from "@/lib/api";
import type { Health } from "@/lib/types";

import CommandPalette from "./CommandPalette";
import RoleSwitcher from "./RoleSwitcher";
import { ToastProvider } from "./ToastProvider";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "核心总览",
    items: [{ href: "/", label: "经营仪表盘", icon: LayoutDashboard }],
  },
  {
    title: "数据基座",
    items: [
      { href: "/sources", label: "数据源", icon: Database },
      { href: "/metadata", label: "元数据", icon: Table2 },
      { href: "/governance", label: "治理工作台", icon: ShieldCheck },
    ],
  },
  {
    title: "语义与知识",
    items: [
      { href: "/metrics", label: "指标注册表", icon: Gauge },
      { href: "/knowledge", label: "行业知识库", icon: BookOpen },
      { href: "/ontology", label: "财务本体", icon: Network },
    ],
  },
  {
    title: "智能消费",
    items: [
      { href: "/query", label: "自然语言问数", icon: MessageSquare },
      { href: "/reports", label: "财务报告", icon: FileText },
    ],
  },
  {
    title: "合规审计",
    items: [{ href: "/security", label: "安全与脱敏", icon: Shield }],
  },
];

const ROUTE_TITLES: { href: string; label: string; group: string }[] = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ href: item.href, label: item.label, group: g.title })),
);

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNav({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="主导航" className="space-y-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          {!collapsed ? (
            <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {group.title}
            </div>
          ) : (
            <div className="mx-3 my-2 border-t border-slate-100" />
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={[
                    "group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all",
                    collapsed ? "justify-center px-2" : "",
                    active
                      ? "bg-slate-900 text-white shadow-sm shadow-slate-900/15"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900",
                  ].join(" ")}
                >
                  <Icon
                    size={16}
                    aria-hidden
                    className={active ? "text-blue-300" : "text-slate-400 group-hover:text-slate-700"}
                  />
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const [healthInfo, setHealthInfo] = useState<Health | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const info = await health();
        if (!cancelled) {
          setHealthInfo(info);
          setHealthError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setHealthInfo(null);
          setHealthError(errorMessage(error));
        }
      }
    };
    load();
    const timer = window.setInterval(load, 30000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentRoute =
    ROUTE_TITLES.find((route) => isActive(pathname, route.href)) ?? ROUTE_TITLES[0];

  const healthy = healthInfo?.status === "ok" && healthInfo?.db_exists;
  const statusText = healthError
    ? "后端不可用"
    : healthInfo
      ? healthInfo.db_exists
        ? "服务就绪"
        : "待播种"
      : "检查中…";

  return (
    <ToastProvider>
      <div className="min-h-screen lg:flex">
        {/* Desktop Sidebar */}
        <aside
          className={[
            "no-print sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200/90 bg-white transition-all duration-200 lg:flex",
            collapsed ? "w-[74px]" : "w-64",
          ].join(" ")}
        >
          <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
            <Link href="/" className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 text-white shadow-sm">
                <Activity size={18} aria-hidden />
              </span>
              {!collapsed ? (
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold tracking-tight text-slate-900">
                    财务 Ontology
                  </div>
                  <div className="truncate text-[11px] font-medium text-slate-400">
                    Intelligence Workbench
                  </div>
                </div>
              ) : null}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"}
              title={collapsed ? "展开侧边栏" : "收起侧边栏"}
            >
              {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-4">
            <SidebarNav pathname={pathname} collapsed={collapsed} />
          </div>

          {!collapsed ? (
            <div className="border-t border-slate-100 p-3">
              <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-3 text-[11px] leading-relaxed text-slate-500">
                <div className="font-semibold text-slate-700">本地演示环境</div>
                <p className="mt-0.5">角色切换仅用于脱敏与权限展示，非生产安全边界。</p>
              </div>
            </div>
          ) : null}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen ? (
          <div
            className="no-print fixed inset-0 z-40 flex bg-slate-950/40 backdrop-blur-[2px] lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <aside
              onClick={(event) => event.stopPropagation()}
              className="flex h-full w-72 flex-col bg-white shadow-2xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <Activity size={18} aria-hidden />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-slate-900">财务 Ontology</div>
                    <div className="text-[11px] text-slate-400">Intelligence Workbench</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                  aria-label="关闭导航"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3">
                <SidebarNav
                  pathname={pathname}
                  collapsed={false}
                  onNavigate={() => setMobileMenuOpen(false)}
                />
              </div>
            </aside>
          </div>
        ) : null}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
            <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
                  aria-label="打开菜单"
                >
                  <Menu size={17} />
                </button>
                <div className="hidden items-center gap-2 text-xs sm:flex">
                  <span className="font-medium text-slate-400">{currentRoute.group}</span>
                  <span className="text-slate-300">/</span>
                  <span className="font-semibold text-slate-900">{currentRoute.label}</span>
                </div>
                <span className="truncate text-sm font-semibold text-slate-900 sm:hidden">
                  {currentRoute.label}
                </span>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-500 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-700"
                  title="打开全局命令面板 (⌘K)"
                >
                  <Search size={13} aria-hidden />
                  <span className="hidden md:inline">快速跳转 / 问数…</span>
                  <kbd className="hidden items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-400 md:inline-flex">
                    <Command size={10} />K
                  </kbd>
                </button>

                <span
                  className={[
                    "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex",
                    healthy
                      ? "border-emerald-200/80 bg-emerald-50/80 text-emerald-700"
                      : healthInfo?.db_exists === false
                        ? "border-amber-200/80 bg-amber-50/80 text-amber-700"
                        : "border-rose-200/80 bg-rose-50/80 text-rose-700",
                  ].join(" ")}
                  title={healthInfo?.db_path ?? healthError ?? undefined}
                >
                  <span className="relative flex h-2 w-2">
                    {healthy ? (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    ) : null}
                    <span
                      className={[
                        "relative inline-flex h-2 w-2 rounded-full",
                        healthy
                          ? "bg-emerald-500"
                          : healthInfo?.db_exists === false
                            ? "bg-amber-500"
                            : "bg-rose-500",
                      ].join(" ")}
                    />
                  </span>
                  <span>{statusText}</span>
                  {healthInfo?.latest_period ? (
                    <span className="tabular-nums text-slate-500">· {healthInfo.latest_period}</span>
                  ) : null}
                </span>

                <RoleSwitcher />
              </div>
            </div>
          </header>

          <main className="print-area mx-auto w-full max-w-[1480px] min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>

          <footer className="no-print border-t border-slate-200/70 bg-white/50 px-4 py-3.5 text-center text-[11px] text-slate-400 sm:px-6 lg:px-8">
            企业财务 Ontology Agent MVP · SQLite 语义底座 · 规则驱动本体与自然语言问数
          </footer>
        </div>
      </div>

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </ToastProvider>
  );
}
