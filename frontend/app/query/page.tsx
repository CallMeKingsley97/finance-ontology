"use client";

import {
  ArrowUpRight,
  BookOpen,
  Clock,
  CornerDownLeft,
  ExternalLink,
  History,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import type { FormEvent } from "react";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

import ChartPanel from "@/components/ChartPanel";
import DataTable from "@/components/DataTable";
import EmptyState from "@/components/EmptyState";
import ErrorAlert from "@/components/ErrorAlert";
import LoadingState from "@/components/LoadingState";
import PageHeader from "@/components/PageHeader";
import SectionCard from "@/components/SectionCard";
import SqlBlock from "@/components/SqlBlock";
import StatusBadge from "@/components/StatusBadge";
import { ask, errorMessage, useDemoRole } from "@/lib/api";
import type { QueryAnswer } from "@/lib/types";

const EXAMPLE_GROUPS = [
  {
    title: "盈利与损益分析",
    items: [
      "2026年10月营业收入",
      "2026年10月营业收入同比",
      "2026Q3 毛利率",
      "2026年10月营业利润",
      "2026年10月净利润",
    ],
  },
  {
    title: "费用与预算管理",
    items: ["2026年10月期间费用构成", "2026年10月收入预算达成率", "近 6 个月收入趋势"],
  },
  {
    title: "资产负债与往来",
    items: [
      "2026年10月资产总额和资产负债率",
      "2026年10月 Top 5 客户",
      "2026年10月应收账款余额",
      "客户明细",
    ],
  },
];

interface HistoryItem {
  id: string;
  question: string;
  answer: QueryAnswer;
  timestamp: string;
}

function QueryWorkbenchInner() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q");
  const [role] = useDemoRole();

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<QueryAnswer | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastQuestionRef = useRef<string | null>(null);
  const mountedRef = useRef(false);
  const initQueryRanRef = useRef(false);

  const runAsk = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    lastQuestionRef.current = trimmed;
    setLoading(true);
    setError(null);
    try {
      const res = await ask(trimmed, 20);
      setAnswer(res);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setHistory((prev) => [
        {
          id,
          question: trimmed,
          answer: res,
          timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
        },
        ...prev.filter((item) => item.question !== trimmed).slice(0, 14),
      ]);
      setActiveHistoryId(id);
    } catch (err) {
      setError(errorMessage(err));
      setAnswer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQ && !initQueryRanRef.current) {
      initQueryRanRef.current = true;
      setQuestion(initialQ);
      void runAsk(initialQ);
    }
  }, [initialQ, runAsk]);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const last = lastQuestionRef.current;
    if (last) void runAsk(last);
  }, [role, runAsk]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runAsk(question);
  };

  const resultColumns = answer
    ? answer.columns.map((column) => ({
        key: column.name,
        label: column.name,
        align: column.type === "number" ? ("right" as const) : ("left" as const),
      }))
    : [];

  const resultRows = answer
    ? answer.rows.map((row) => {
        if (Array.isArray(row)) {
          const record: Record<string, unknown> = {};
          answer.columns.forEach((column, index) => {
            record[column.name] = row[index];
          });
          return record;
        }
        return row as Record<string, unknown>;
      })
    : [];

  const provenance = answer?.provenance;
  const metricCard = answer?.metric_card;
  const candidates = answer?.candidates ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={MessageSquare}
        title="自然语言问数"
        description="中文财务问题 → 期间与指标意图解析 → 参数化只读 SQL → 角色分级脱敏 → 口径与溯源可信交付。"
      />

      <div className="grid gap-5 lg:grid-cols-[290px_minmax(0,1fr)]">
        {/* Left Sidebar: Examples + Session History */}
        <div className="space-y-4">
          <SectionCard
            title="提问模板库"
            description="点击示例问题立即执行问数"
          >
            <div className="space-y-4">
              {EXAMPLE_GROUPS.map((group) => (
                <div key={group.title}>
                  <div className="mb-1.5 text-[11px] font-semibold text-slate-400">{group.title}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((example) => (
                      <button
                        key={example}
                        type="button"
                        onClick={() => {
                          setQuestion(example);
                          void runAsk(example);
                        }}
                        className="cursor-pointer rounded-lg border border-slate-200/90 bg-slate-50/70 px-2.5 py-1 text-left text-[11px] font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-800"
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="会话历史"
            description={`本次保留 ${history.length} 条记录`}
            actions={
              history.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <Trash2 size={11} aria-hidden />
                  清空
                </button>
              ) : null
            }
          >
            {history.length === 0 ? (
              <div className="flex items-center gap-2 py-3 text-xs text-slate-400">
                <History size={14} aria-hidden />
                <span>提问后将在这里保留历史</span>
              </div>
            ) : (
              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-0.5">
                {history.map((item) => {
                  const active = item.id === activeHistoryId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setQuestion(item.question);
                        setAnswer(item.answer);
                        setActiveHistoryId(item.id);
                        lastQuestionRef.current = item.question;
                      }}
                      className={[
                        "w-full cursor-pointer rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                        active
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50",
                      ].join(" ")}
                    >
                      <div className="truncate font-medium">{item.question}</div>
                      <div
                        className={`mt-0.5 flex items-center justify-between text-[10px] ${
                          active ? "text-slate-300" : "text-slate-400"
                        }`}
                      >
                        <span>{item.answer.answerable ? item.answer.intent : "不可回答"}</span>
                        <span>{item.timestamp}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Main Query & Answer Workspace */}
        <div className="min-w-0 space-y-5">
          <div className="card p-4 sm:p-5">
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  当前演示角色：<span className="font-mono font-semibold text-slate-800">{role}</span>
                  （切换角色后将自动按新权限重跑最近一次提问）
                </span>
                <span className="text-[11px] text-slate-400">支持 Enter 快速提问</span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Sparkles
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600"
                    aria-hidden
                  />
                  <input
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder="输入中文财务问题，例如：2026年10月营业收入同比 或 2026Q3 毛利率"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600 focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !question.trim()}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <RefreshCw size={15} className="animate-spin" aria-hidden />
                  ) : (
                    <CornerDownLeft size={15} aria-hidden />
                  )}
                  提问
                </button>
              </div>
            </form>
          </div>

          {loading ? <LoadingState text="正在解析意图、匹配本体口径并执行只读 SQL…" /> : null}
          {error ? (
            <ErrorAlert
              message={error}
              onRetry={() => (lastQuestionRef.current ? void runAsk(lastQuestionRef.current) : undefined)}
            />
          ) : null}

          {!loading && !error && !answer ? (
            <EmptyState
              title="准备好开始财务问数"
              description="从左侧选择任意示例问题或直接输入自然语言问题；系统将返回精确答案、可审计 SQL 与指标口径。"
            />
          ) : null}

          {answer ? (
            <div className="space-y-5">
              {/* Layer 1: Answer Highlight Card */}
              <div className="card overflow-hidden border-slate-200/90">
                <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-blue-50/40 px-5 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        status={answer.answerable ? "ok" : "unanswered"}
                        label={answer.answerable ? "已解答" : "无法回答"}
                      />
                      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                        意图：{answer.intent}
                      </span>
                      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-slate-600">
                        引擎：{answer.engine}
                      </span>
                    </div>
                    {provenance ? (
                      <span className="inline-flex items-center gap-1 tabular-nums text-[11px] text-slate-500">
                        <Clock size={12} aria-hidden />
                        {provenance.elapsed_ms} ms
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-4 p-5">
                  <p className="text-base font-medium leading-relaxed text-slate-900">
                    {answer.answer}
                  </p>

                  {candidates.length > 0 ? (
                    <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-3.5">
                      <div className="mb-2 text-xs font-semibold text-blue-900">
                        匹配到多个候选指标，请选择精确指标重新查询：
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {candidates.map((cand) => (
                          <button
                            key={`${cand.metric_code}-${cand.alias}`}
                            type="button"
                            onClick={() => {
                              const nextQ = provenance?.period_code
                                ? `${provenance.period_code} ${cand.metric_name}`
                                : cand.metric_name;
                              setQuestion(nextQ);
                              void runAsk(nextQ);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-50"
                          >
                            <span>{cand.metric_name}</span>
                            <span className="font-mono text-[10px] text-blue-500">{cand.metric_code}</span>
                            <ArrowUpRight size={12} aria-hidden />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {answer.suggestions.length > 0 ? (
                    <div>
                      <div className="mb-2 text-xs font-semibold text-slate-600">推荐追问 / 示例问法</div>
                      <div className="flex flex-wrap gap-1.5">
                        {answer.suggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => {
                              setQuestion(suggestion);
                              void runAsk(suggestion);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-800"
                          >
                            {suggestion}
                            <ArrowUpRight size={11} aria-hidden />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {answer.masked_columns.length > 0 ? (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
                      <ShieldAlert size={15} className="mt-0.5 shrink-0" aria-hidden />
                      <span>
                        当前角色 <span className="font-mono font-semibold">{role}</span> 下已对敏感列执行后端脱敏：
                        <span className="font-mono font-medium">{answer.masked_columns.join("、")}</span>
                      </span>
                    </div>
                  ) : null}

                  {answer.warnings.length > 0 ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
                      {answer.warnings.map((warning, index) => (
                        <div key={index}>{warning}</div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Layer 2: Metric Card (if present) */}
              {metricCard ? (
                <SectionCard
                  title={`关联口径卡：${metricCard.name}`}
                  description={`编码 ${metricCard.code}${metricCard.version ? ` · 认证版本 ${metricCard.version}` : ""}${metricCard.unit ? ` · 单位 ${metricCard.unit}` : ""}`}
                  badge={<BookOpen size={14} className="text-blue-600" aria-hidden />}
                >
                  <div className="grid gap-3 text-xs sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      <div className="font-semibold text-slate-700">指标定义与公式</div>
                      <p className="mt-1 leading-relaxed text-slate-600">{metricCard.definition}</p>
                      <p className="mt-2 font-mono text-[11px] text-slate-500">
                        公式：{metricCard.formula_text || "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      <div className="font-semibold text-slate-700">准则依据与口径边界</div>
                      <p className="mt-1 leading-relaxed text-slate-600">
                        {metricCard.basis || "使用内置标准口径"}
                      </p>
                      {metricCard.source_name ? (
                        <div className="mt-2 flex items-center gap-1 text-[11px] text-blue-700">
                          <span>来源：{metricCard.source_name}</span>
                          {metricCard.source_url ? (
                            <a
                              href={metricCard.source_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 underline"
                            >
                              <ExternalLink size={10} />
                            </a>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </SectionCard>
              ) : null}

              {/* Layer 3: Visualization & Table */}
              {answer.chart &&
              answer.chart.type !== "none" &&
              (answer.chart.spec.series?.length ?? 0) > 0 ? (
                <SectionCard title="可视化图表">
                  <ChartPanel
                    type={answer.chart.type}
                    labels={answer.chart.spec.labels ?? []}
                    series={answer.chart.spec.series ?? []}
                    height={300}
                  />
                </SectionCard>
              ) : null}

              <SectionCard title="明细结果表" description={`共返回 ${answer.row_count} 行`}>
                <DataTable
                  columns={resultColumns}
                  rows={resultRows}
                  sensitiveColumns={answer.masked_columns}
                  emptyText="查询未返回数据行"
                  maxHeight={420}
                />
              </SectionCard>

              {/* Layer 4: SQL & Provenance */}
              <div className="grid gap-5 xl:grid-cols-2">
                <SectionCard title="生成的只读 SQL" description="单条 SELECT · 命名参数 · 只读守卫校验">
                  <SqlBlock sql={answer.sql} />
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{answer.explanation}</p>
                </SectionCard>

                <SectionCard title="计算假设与血缘溯源">
                  <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                      <div className="text-slate-500">会计期间</div>
                      <div className="mt-1 font-semibold text-slate-900">
                        {provenance?.period_code || "—"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                      <div className="text-slate-500">比较期</div>
                      <div className="mt-1 font-semibold text-slate-900">
                        {provenance?.comparison_period ?? "—"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                      <div className="text-slate-500">本体版本</div>
                      <div className="mt-1 font-semibold text-slate-900">
                        {provenance?.ontology_version || "—"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 sm:col-span-2">
                      <div className="text-slate-500">指标编码</div>
                      <div className="mt-1 font-mono text-[11px] font-medium text-slate-800">
                        {(provenance?.metric_codes ?? []).length
                          ? provenance?.metric_codes.join(", ")
                          : "—"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                      <div className="text-slate-500">知识包版本</div>
                      <div className="mt-1 font-semibold text-slate-900">
                        {provenance?.knowledge_version || "—"}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className="mb-1.5 text-xs font-semibold text-slate-700">分析假设与边界</div>
                    <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-600">
                      {answer.assumptions.length ? (
                        answer.assumptions.map((item, index) => <li key={index}>{item}</li>)
                      ) : (
                        <li>无额外假设</li>
                      )}
                    </ul>
                  </div>
                </SectionCard>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function QueryPage() {
  return (
    <Suspense fallback={<LoadingState text="正在初始化智能问数工作台…" />}>
      <QueryWorkbenchInner />
    </Suspense>
  );
}
