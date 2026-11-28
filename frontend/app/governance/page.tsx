"use client";

import { AlertTriangle, CheckCircle2, Database, RefreshCw, ShieldCheck, TableProperties } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

import ErrorAlert from "@/components/ErrorAlert";
import KpiCard from "@/components/KpiCard";
import LoadingState from "@/components/LoadingState";
import PageHeader from "@/components/PageHeader";
import Tabs, { tabButtonId, tabPanelId } from "@/components/Tabs";
import { useToast } from "@/components/ToastProvider";
import CatalogPanel from "@/components/governance/CatalogPanel";
import QualityPanel from "@/components/governance/QualityPanel";
import SyncMonitorPanel, { type ActionFeedback } from "@/components/governance/SyncMonitorPanel";
import {
  ApiError,
  catalogSummary,
  errorMessage,
  syncAll,
  syncRun,
  syncRuns,
  syncSource,
  syncSources,
  useDemoRole,
} from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { CatalogSummary, SyncRun, SyncSourcesResponse } from "@/lib/types";

const FAILED_STATUSES = new Set(["failed", "dead_letter", "partial"]);
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function toActionFeedback(error: unknown): ActionFeedback {
  if (error instanceof ApiError) {
    let message = error.message;
    const details = error.details as { run_id?: string } | undefined;
    if (error.code === "SYNC_ALREADY_RUNNING" && details?.run_id) {
      message = `${message}（运行 ID：${details.run_id}）`;
    }
    if (error.code === "STAGING_UNAVAILABLE") {
      message = "staging 库不可用，请检查部署配置或稍后重试。";
    }
    return { message, details: error.details };
  }
  return { message: errorMessage(error) };
}

function withinSevenDays(value: string): boolean {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return false;
  return Date.now() - timestamp <= SEVEN_DAYS_MS;
}

function GovernanceWorkbench() {
  const router = useRouter();
  const pathname = usePathname() ?? "/governance";
  const searchParams = useSearchParams();
  const [role] = useDemoRole();
  const { toast } = useToast();

  const tabParam = searchParams.get("tab");
  const tab = tabParam === "catalog" ? "catalog" : tabParam === "quality" ? "quality" : "sync";
  const selectedSource = searchParams.get("source");
  const runParam = searchParams.get("run");
  const tableParam = searchParams.get("table");
  const selectedTable = tableParam && /^\d+$/.test(tableParam) ? Number(tableParam) : null;

  const [summary, setSummary] = useState<CatalogSummary | null>(null);
  const [sourceData, setSourceData] = useState<SyncSourcesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [runs, setRuns] = useState<SyncRun[]>([]);
  const [runsError, setRunsError] = useState<string | null>(null);
  const [runFilter, setRunFilter] = useState("");
  const [failureCount, setFailureCount] = useState(0);

  const [expandedRun, setExpandedRun] = useState<SyncRun | null>(null);
  const [runDetailLoading, setRunDetailLoading] = useState(false);
  const [runDetailError, setRunDetailError] = useState<string | null>(null);

  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);
  const [actionError, setActionError] = useState<ActionFeedback | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const setParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      });
      const text = params.toString();
      router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const loadOverview = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const [summaryResult, sourcesResult] = await Promise.all([catalogSummary(), syncSources()]);
      setSummary(summaryResult);
      setSourceData(sourcesResult);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  const loadRuns = useCallback(
    async (quiet = false) => {
      try {
        const [list, recent] = await Promise.all([
          syncRuns({
            source_id: selectedSource ?? undefined,
            status: runFilter || undefined,
            limit: 20,
          }),
          syncRuns({ limit: 100 }),
        ]);
        setRuns(list.items);
        setFailureCount(
          recent.items.filter(
            (item) => FAILED_STATUSES.has(item.status) && withinSevenDays(item.created_at),
          ).length,
        );
        setRunsError(null);
      } catch (err) {
        setRunsError(errorMessage(err));
        if (!quiet) setRuns([]);
      }
    },
    [runFilter, selectedSource],
  );

  const loadRunDetail = useCallback(async (runId: string, quiet = false) => {
    if (!quiet) setRunDetailLoading(true);
    try {
      const result = await syncRun(runId);
      setExpandedRun(result);
      setRunDetailError(null);
    } catch (err) {
      setRunDetailError(errorMessage(err));
      setExpandedRun(null);
    } finally {
      if (!quiet) setRunDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  useEffect(() => {
    if (!runParam) {
      setExpandedRun(null);
      setRunDetailError(null);
      return;
    }
    void loadRunDetail(runParam);
  }, [runParam, loadRunDetail]);

  const hasActiveRun = runs.some((run) => run.status === "queued" || run.status === "running");
  const hasRetryingSource = (sourceData?.items ?? []).some((item) => {
    if (item.sync_status !== "failed" || !item.last_run_at) return false;
    const timestamp = new Date(item.last_run_at).getTime();
    return Number.isFinite(timestamp) && Date.now() - timestamp < 60_000;
  });
  const shouldPoll = hasActiveRun || hasRetryingSource;

  useEffect(() => {
    if (!shouldPoll) return;
    let cancelled = false;
    const tick = async () => {
      if (document.hidden || cancelled) return;
      await Promise.all([loadOverview(true), loadRuns(true)]);
      if (runParam && !cancelled) await loadRunDetail(runParam, true);
    };
    const timer = window.setInterval(() => {
      void tick();
    }, 3000);
    const onVisible = () => {
      if (!document.hidden) void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [shouldPoll, loadOverview, loadRuns, loadRunDetail, runParam]);

  const handleSyncSource = async (sourceId: string) => {
    setSyncingId(sourceId);
    setActionError(null);
    setActionNotice(null);
    try {
      const result = await syncSource(sourceId);
      const msg = `已提交同步任务 ${result.run_id}，运行状态将自动刷新。`;
      setActionNotice(msg);
      toast({ title: "已提交单源同步", description: msg, tone: "success" });
      await Promise.all([loadRuns(true), loadOverview(true)]);
    } catch (err) {
      const fb = toActionFeedback(err);
      setActionError(fb);
      toast({ title: "同步提交失败", description: fb.message, tone: "error" });
    } finally {
      setSyncingId(null);
    }
  };

  const handleSyncAll = async () => {
    setBatchLoading(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const result = await syncAll({});
      const skippedText = result.skipped.length ? `，跳过 ${result.skipped.length} 个运行中源` : "";
      const msg = `已提交 ${result.runs.length} 个同步任务${skippedText}。`;
      setActionNotice(msg);
      toast({ title: "批量同步已提交", description: msg, tone: "success" });
      await Promise.all([loadRuns(true), loadOverview(true)]);
    } catch (err) {
      const fb = toActionFeedback(err);
      setActionError(fb);
      toast({ title: "批量同步失败", description: fb.message, tone: "error" });
    } finally {
      setBatchLoading(false);
    }
  };

  const handleToggleRun = (runId: string) => {
    setParams({ tab: "sync", run: runParam === runId ? null : runId });
  };

  const sourceCount = sourceData?.items.length ?? 0;
  const isAdmin = role === "admin";

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ShieldCheck}
        title="数据治理工作台"
        description={`数据同步调度、元数据目录认领与质量规则守护一站式工作台${
          summary?.last_sync_at ? ` · 最近同步 ${formatDate(summary.last_sync_at)}` : ""
        }`}
        badge={
          shouldPoll ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" />
              自动轮询刷新中
            </span>
          ) : null
        }
        notice={
          !isAdmin ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-800">
              当前角色为 <span className="font-mono font-semibold">{role}</span>，触发同步仅{" "}
              <span className="font-mono font-semibold">admin</span> 可用；目录编辑与质量运行{" "}
              <span className="font-mono font-semibold">admin / analyst</span> 可用，viewer 只读。
            </div>
          ) : null
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                void loadOverview();
                void loadRuns();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden />
              刷新
            </button>
            {isAdmin ? (
              <button
                type="button"
                onClick={() => void handleSyncAll()}
                disabled={batchLoading || sourceCount === 0}
                title={sourceCount === 0 ? "暂无可同步的外部数据源" : "同步全部已注册外部数据源"}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShieldCheck size={13} aria-hidden />
                {batchLoading ? "提交中…" : "全部同步"}
              </button>
            ) : null}
          </>
        }
      />

      {error ? (
        <ErrorAlert
          message={error}
          onRetry={() => {
            void loadOverview();
            void loadRuns();
          }}
        />
      ) : null}

      {loading && !summary ? <LoadingState text="正在加载治理工作台…" /> : null}

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="待认领表"
          formatted={`${summary?.tables_unclaimed ?? 0} 张`}
          icon={TableProperties}
          tone="amber"
        />
        <KpiCard
          label="待补充字段"
          formatted={`${summary?.columns_pending ?? 0} 个`}
          icon={Database}
          tone="blue"
        />
        <KpiCard
          label="失败运行（7 天）"
          formatted={`${failureCount} 次`}
          icon={AlertTriangle}
          tone={failureCount > 0 ? "rose" : "emerald"}
        />
        <KpiCard
          label="已同步数据源"
          formatted={`${summary?.sources_synced ?? 0}/${summary?.sources_total ?? 0}`}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <Tabs
        idPrefix="governance"
        ariaLabel="治理视图"
        variant="pills"
        value={tab}
        onChange={(next) => setParams({ tab: next })}
        items={[
          { value: "sync", label: "同步监控", badge: runs.length },
          { value: "catalog", label: "元数据目录", badge: summary?.tables_total },
          { value: "quality", label: "质量规则" },
        ]}
      />

      {tab === "sync" ? (
        <div
          role="tabpanel"
          id={tabPanelId("governance", "sync")}
          aria-labelledby={tabButtonId("governance", "sync")}
        >
          <SyncMonitorPanel
            role={role}
            items={sourceData?.items ?? []}
            lastBatchAt={sourceData?.last_batch_at ?? null}
            loading={loading}
            error={null}
            onRefresh={() => {
              void loadOverview();
              void loadRuns();
            }}
            selectedSource={selectedSource}
            onSelectSource={(sourceId) => setParams({ tab: "sync", source: sourceId })}
            onSyncSource={(sourceId) => void handleSyncSource(sourceId)}
            syncingId={syncingId}
            actionError={actionError}
            actionNotice={actionNotice}
            runs={runs}
            runsError={runsError}
            runFilter={runFilter}
            onRunFilterChange={setRunFilter}
            expandedRunId={runParam}
            expandedRun={expandedRun}
            expandedLoading={runDetailLoading}
            expandedError={runDetailError}
            onToggleRun={handleToggleRun}
            onGoCatalog={() => setParams({ tab: "catalog" })}
          />
        </div>
      ) : tab === "catalog" ? (
        <div
          role="tabpanel"
          id={tabPanelId("governance", "catalog")}
          aria-labelledby={tabButtonId("governance", "catalog")}
        >
          <CatalogPanel
            role={role}
            selectedId={selectedTable}
            onSelect={(tableId) =>
              setParams({ tab: "catalog", table: tableId === null ? null : String(tableId) })
            }
            onChanged={() => void loadOverview(true)}
          />
        </div>
      ) : (
        <div
          role="tabpanel"
          id={tabPanelId("governance", "quality")}
          aria-labelledby={tabButtonId("governance", "quality")}
        >
          <QualityPanel role={role} onChanged={() => void loadOverview(true)} />
        </div>
      )}
    </div>
  );
}

export default function GovernancePage() {
  return (
    <Suspense fallback={<LoadingState text="正在加载治理工作台…" />}>
      <GovernanceWorkbench />
    </Suspense>
  );
}
