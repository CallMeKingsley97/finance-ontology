"use client";

import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  DollarSign,
  FileText,
  Gauge,
  LayoutDashboard,
  MessageSquare,
  Network,
  Percent,
  RefreshCw,
  Shield,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import ChartPanel from "@/components/ChartPanel";
import DataTable from "@/components/DataTable";
import EmptyState from "@/components/EmptyState";
import ErrorAlert from "@/components/ErrorAlert";
import KpiCard from "@/components/KpiCard";
import LoadingState from "@/components/LoadingState";
import PageHeader from "@/components/PageHeader";
import SectionCard from "@/components/SectionCard";
import StatusBadge from "@/components/StatusBadge";
import { dashboard, errorMessage, useDemoRole } from "@/lib/api";
import type { DashboardSummary } from "@/lib/types";

const QUICK_LINKS = [
  { href: "/sources", label: "数据源与播种", desc: "连接与初始化业务库", icon: Database },
  { href: "/metadata", label: "元数据浏览", desc: "表结构与脱敏样本", icon: LayoutDashboard },
  { href: "/metrics", label: "指标注册表", desc: "统一口径与版本认证", icon: Gauge },
  { href: "/ontology", label: "财务本体", desc: "术语映射与关系图谱", icon: Network },
  { href: "/query", label: "自然语言问数", desc: "中文问答与 SQL 溯源", icon: MessageSquare },
  { href: "/reports", label: "财务报告", desc: "报表包与一键导出", icon: FileText },
  { href: "/security", label: "安全与脱敏", desc: "分级掩码与查询审计", icon: Shield },
];

const KPI_ICONS = [DollarSign, TrendingUp, Activity, Percent, BarChart3, Gauge];
const KPI_TONES = ["blue", "emerald", "default", "amber", "blue", "emerald"] as const;

export default function DashboardPage() {
  const [role] = useDemoRole();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<"line" | "bar">("line");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await dashboard());
    } catch (err) {
      setError(errorMessage(err));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) return <LoadingState text="正在加载经营仪表盘…" />;
  if (error && !data) {
    return (
      <div className="space-y-4">
        <ErrorAlert message={error} onRetry={load} />
        <EmptyState
          title="数据库可能尚未播种"
          description="请先前往数据源页面执行“重新播种”，生成 mock 财务数据。"
          action={
            <Link
              href="/sources"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              前往数据源
              <ArrowRight size={14} aria-hidden />
            </Link>
          }
        />
      </div>
    );
  }
  if (!data) return <EmptyState title="暂无仪表盘数据" />;

  const reconChecks = data.reconciliation.checks ?? [];
  const reconPassedCount = reconChecks.filter((item) => item.passed).length;

  const pipelineSteps = [
    {
      step: "01",
      title: "数据接入",
      stat: `${data.counts.tables} 张业务表`,
      href: "/sources",
    },
    {
      step: "02",
      title: "语义建模",
      stat: `${data.counts.terms} 个本体术语`,
      href: "/ontology",
    },
    {
      step: "03",
      title: "指标与关系",
      stat: `${data.counts.relations} 关系 · ${data.counts.sql_attributes} 属性`,
      href: "/metrics",
    },
    {
      step: "04",
      title: "智能问数",
      stat: `${data.counts.queries} 条查询审计`,
      href: "/query",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="经营仪表盘"
        description={`最新会计期间 ${data.latest_period ?? "—"} · 当前演示角色 ${role} · 财务核心指标与勾稽态势总览`}
        badge={
          <span
            className={[
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
              data.reconciliation.passed
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-rose-200 bg-rose-50 text-rose-700",
            ].join(" ")}
          >
            {data.reconciliation.passed ? (
              <CheckCircle2 size={13} aria-hidden />
            ) : (
              <ShieldAlert size={13} aria-hidden />
            )}
            勾稽校验 {data.reconciliation.passed ? "全部通过" : "存在异常"}（{reconPassedCount}/{reconChecks.length}）
          </span>
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden />
              刷新
            </button>
            <Link
              href="/query"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
            >
              <MessageSquare size={13} aria-hidden />
              发起自然语言问数
            </Link>
          </>
        }
      />

      {/* 业财闭环链路卡 */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {pipelineSteps.map((item) => (
          <Link
            key={item.step}
            href={item.href}
            className="card-interactive group flex items-center justify-between px-4 py-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-blue-600">
                <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono">{item.step}</span>
                <span className="text-slate-500">{item.title}</span>
              </div>
              <div className="mt-1 truncate text-sm font-semibold text-slate-900 tabular-nums">
                {item.stat}
              </div>
            </div>
            <ArrowRight
              size={15}
              className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700"
              aria-hidden
            />
          </Link>
        ))}
      </div>

      {/* 6 大核心财务 KPI */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-3 xl:grid-cols-6">
        {data.kpis.map((item, idx) => (
          <KpiCard
            key={item.key}
            label={item.label}
            value={item.value ?? undefined}
            unit={item.unit}
            formatted={item.formatted}
            changePct={item.change_pct}
            trend={item.trend}
            icon={KPI_ICONS[idx % KPI_ICONS.length]}
            tone={KPI_TONES[idx % KPI_TONES.length]}
          />
        ))}
      </div>

      {/* 趋势图表 + 快捷入口 */}
      <div className="grid gap-5 lg:grid-cols-3">
        <SectionCard
          title="近 12 期营业收入与净利润走势"
          description="按会计期间汇总的收入类科目发生额与净利润趋势"
          className="lg:col-span-2"
          actions={
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setChartMode("line")}
                className={[
                  "cursor-pointer rounded-lg px-2.5 py-1 font-medium transition-colors",
                  chartMode === "line" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500",
                ].join(" ")}
              >
                趋势图
              </button>
              <button
                type="button"
                onClick={() => setChartMode("bar")}
                className={[
                  "cursor-pointer rounded-lg px-2.5 py-1 font-medium transition-colors",
                  chartMode === "bar" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500",
                ].join(" ")}
              >
                柱状图
              </button>
            </div>
          }
        >
          <ChartPanel
            type={chartMode}
            labels={data.trend.map((item) => item.period)}
            series={[
              { name: "营业收入", data: data.trend.map((item) => item.revenue) },
              { name: "净利润", data: data.trend.map((item) => item.net_profit) },
            ]}
            height={320}
          />
        </SectionCard>

        <SectionCard title="工作台直达" description="业财本体与分析能力快捷入口">
          <div className="space-y-2">
            {QUICK_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/40 px-3 py-2.5 transition-all hover:border-slate-300 hover:bg-white hover:shadow-2xs"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-slate-600 shadow-2xs group-hover:bg-slate-900 group-hover:text-white transition-colors">
                      <Icon size={14} aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-slate-800">
                        {link.label}
                      </span>
                      <span className="block truncate text-[11px] text-slate-400">{link.desc}</span>
                    </span>
                  </span>
                  <ArrowRight
                    size={13}
                    className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700"
                    aria-hidden
                  />
                </Link>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {/* 勾稽校验明细 */}
      <SectionCard
        title="财务勾稽校验明细"
        description="覆盖资产=负债+权益、流动/非流动拆分与利润表核心等式"
        badge={
          <StatusBadge
            status={data.reconciliation.passed ? "passed" : "failed"}
            label={`${reconPassedCount}/${reconChecks.length} 项通过`}
          />
        }
      >
        <DataTable
          columns={[
            { key: "name", label: "校验项" },
            { key: "left", label: "左侧口径", align: "right" },
            { key: "right", label: "右侧口径", align: "right" },
            { key: "diff", label: "差异", align: "right" },
            {
              key: "passed",
              label: "校验结果",
              align: "center",
              render: (_row, value) => <StatusBadge status={value ? "passed" : "failed"} />,
            },
          ]}
          rows={reconChecks.map((check) => ({
            name: check.name,
            left: check.left.toLocaleString("zh-CN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }),
            right: check.right.toLocaleString("zh-CN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }),
            diff: check.diff.toFixed(2),
            passed: check.passed,
          }))}
          emptyText="暂无校验结果"
        />
      </SectionCard>
    </div>
  );
}
