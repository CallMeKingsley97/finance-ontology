"use client";

import {
  Database,
  HardDrive,
  Play,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import ConfirmDialog from "@/components/ConfirmDialog";
import DataTable from "@/components/DataTable";
import EmptyState from "@/components/EmptyState";
import ErrorAlert from "@/components/ErrorAlert";
import LoadingState from "@/components/LoadingState";
import PageHeader from "@/components/PageHeader";
import SectionCard from "@/components/SectionCard";
import SourceMetadataPanel from "@/components/SourceMetadataPanel";
import SourceWizard from "@/components/SourceWizard";
import StatusBadge from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import {
  deleteSource,
  errorMessage,
  replaceSourceFile,
  seedSource,
  sources,
  syncSource,
  syncSources,
  testSource,
  testSourceById,
  useDemoRole,
} from "@/lib/api";
import { formatBytes, formatDate, formatRelativeTime } from "@/lib/format";
import type { SeedResult, SourceItem, SourceTestResult, SyncSourceStatus } from "@/lib/types";

const FILE_KINDS = new Set(["csv", "excel", "sqlite"]);

function KindBadge({ kind }: { kind: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100/80 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-700">
      {kind}
    </span>
  );
}

export default function SourcesPage() {
  const [role] = useDemoRole();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [sourceList, setSourceList] = useState<SourceItem[]>([]);
  const [syncById, setSyncById] = useState<Record<string, SyncSourceStatus>>({});
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [testLoadingId, setTestLoadingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, SourceTestResult>>({});

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [seedLoading, setSeedLoading] = useState(false);
  const [seedResult, setSeedResult] = useState<SeedResult | null>(null);
  const [seedError, setSeedError] = useState<string | null>(null);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [metadataSource, setMetadataSource] = useState<SourceItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SourceItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isAdmin = role === "admin";
  const builtin = sourceList.find((item) => item.id === "sqlite-local");
  const registered = sourceList.filter((item) => item.id !== "sqlite-local");

  const loadSources = useCallback(async () => {
    setLoading(true);
    setSourceError(null);
    const [sourceResult, syncResult] = await Promise.allSettled([sources(), syncSources()]);
    if (sourceResult.status === "fulfilled") {
      setSourceList(sourceResult.value.items);
    } else {
      setSourceError(errorMessage(sourceResult.reason));
      setSourceList([]);
    }
    if (syncResult.status === "fulfilled") {
      setSyncById(
        Object.fromEntries(syncResult.value.items.map((item) => [item.source_id, item])),
      );
      setSyncError(null);
    } else {
      setSyncById({});
      setSyncError(errorMessage(syncResult.reason));
    }
    setLoading(false);
  }, [role]);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const handleSyncSource = async (source: SourceItem) => {
    setSyncingId(source.id);
    setActionError(null);
    try {
      await syncSource(source.id);
      toast({ title: "已提交同步任务", description: `数据源「${source.name}」开始后台同步`, tone: "success" });
      await loadSources();
    } catch (err) {
      const msg = errorMessage(err);
      setActionError(msg);
      toast({ title: "同步提交失败", description: msg, tone: "error" });
    } finally {
      setSyncingId(null);
    }
  };

  const handleTest = async (source: SourceItem) => {
    setTestLoadingId(source.id);
    setActionError(null);
    try {
      const result =
        source.id === "sqlite-local"
          ? await testSource({})
          : await testSourceById(source.id);
      setTestResults((current) => ({ ...current, [source.id]: result }));
      toast({
        title: "连接测试通过",
        description: `${source.name} · ${result.table_count} 张表 · ${result.latency_ms} ms`,
        tone: "success",
      });
      await loadSources();
    } catch (err) {
      const msg = errorMessage(err);
      setActionError(msg);
      toast({ title: "连接测试失败", description: msg, tone: "error" });
    } finally {
      setTestLoadingId(null);
    }
  };

  const handleSeed = async () => {
    setSeedLoading(true);
    setSeedError(null);
    try {
      const result = await seedSource({ reset: true });
      setSeedResult(result);
      setConfirmOpen(false);
      toast({
        title: "数据库播种完成",
        description: `共重建 ${result.tables.length} 张表，耗时 ${result.duration_ms} ms`,
        tone: "success",
      });
      await loadSources();
    } catch (err) {
      setSeedError(errorMessage(err));
    } finally {
      setSeedLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await deleteSource(deleteTarget.id);
      toast({ title: "数据源已删除", description: deleteTarget.name, tone: "info" });
      setDeleteTarget(null);
      await loadSources();
    } catch (err) {
      setDeleteError(errorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleReplace = async (source: SourceItem, file: File | null) => {
    if (!file) return;
    setActionError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      await replaceSourceFile(source.id, form);
      toast({ title: "源文件已替换", description: `${source.name} (${file.name})`, tone: "success" });
      await loadSources();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const renderTestResult = (source: SourceItem) => {
    const result = testResults[source.id];
    if (!result) return null;
    return (
      <div className="mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-[11px] font-medium text-emerald-700">
        连接测试通过 · {result.table_count} 张表 · {result.latency_ms} ms
        {result.server_version ? ` · ${result.server_version}` : ""}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Database}
        title="数据源管理"
        description="管理内置 SQLite 业务演示库与外部结构化数据源；支持连通性探测、文件替换与元数据快照浏览。"
        notice={
          !isAdmin ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-800">
              当前角色为 <span className="font-mono font-semibold">{role}</span>，新增、测试、播种、上传与删除仅{" "}
              <span className="font-mono font-semibold">admin</span> 可用；你仍可浏览数据源列表与元数据快照。
            </div>
          ) : null
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => void loadSources()}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden />
              刷新
            </button>
            {isAdmin ? (
              <button
                type="button"
                onClick={() => setWizardOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
              >
                <Plus size={14} aria-hidden />
                新增数据源
              </button>
            ) : null}
          </>
        }
      />

      {loading && sourceList.length === 0 ? <LoadingState text="正在读取数据源…" /> : null}
      {sourceError ? <ErrorAlert message={sourceError} onRetry={loadSources} /> : null}
      {actionError ? <ErrorAlert message={actionError} /> : null}
      {syncError ? (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
          同步状态暂不可用：{syncError}
        </div>
      ) : null}

      {builtin ? (
        <SectionCard
          title={builtin.name}
          description="内置核心业务库，支撑全站 KPI、本体生成、问数与财务报告"
          badge={<KindBadge kind={builtin.kind} />}
          actions={
            <>
              <button
                type="button"
                onClick={() => void handleTest(builtin)}
                disabled={!isAdmin || testLoadingId === builtin.id}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                title={!isAdmin ? "仅 admin 可测试连接" : undefined}
              >
                {testLoadingId === builtin.id ? (
                  <RefreshCw size={13} className="animate-spin" aria-hidden />
                ) : (
                  <Play size={13} aria-hidden />
                )}
                测试连接
              </button>
              <button
                type="button"
                onClick={() => setMetadataSource(builtin)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Settings2 size={13} aria-hidden />
                浏览元数据
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={!isAdmin}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                title={!isAdmin ? "仅 admin 可重新播种" : undefined}
              >
                <HardDrive size={13} aria-hidden />
                重新播种
              </button>
            </>
          }
        >
          <dl className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <dt className="text-slate-500">运行状态</dt>
              <dd className="mt-1.5"><StatusBadge status={builtin.status} /></dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <dt className="text-slate-500">业务表数量</dt>
              <dd className="mt-1.5 tabular-nums text-base font-bold text-slate-900">{builtin.table_count}</dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <dt className="text-slate-500">文件体积</dt>
              <dd className="mt-1.5 tabular-nums text-base font-bold text-slate-900">{formatBytes(builtin.size_bytes)}</dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <dt className="text-slate-500">最近播种时间</dt>
              <dd className="mt-1.5 font-medium text-slate-900">{formatDate(builtin.last_seeded_at)}</dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:col-span-4">
              <dt className="text-slate-500">数据库物理路径</dt>
              <dd className="mt-1 break-all font-mono text-xs text-slate-700">{builtin.path}</dd>
            </div>
          </dl>
          {renderTestResult(builtin)}
        </SectionCard>
      ) : null}

      {registered.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-800">
            已接入外部数据源（{registered.length}）
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {registered.map((source) => (
              <SectionCard
                key={source.id}
                title={source.name}
                description={source.original_filename ?? undefined}
                badge={<KindBadge kind={source.kind} />}
                actions={
                  <>
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => void handleSyncSource(source)}
                        disabled={syncingId === source.id || syncById[source.id]?.sync_status === "running"}
                        title={
                          syncById[source.id]?.sync_status === "running"
                            ? "该源已有运行中的同步任务"
                            : "触发单源同步"
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <RefreshCw
                          size={12}
                          className={
                            syncingId === source.id || syncById[source.id]?.sync_status === "running"
                              ? "animate-spin"
                              : ""
                          }
                          aria-hidden
                        />
                        {syncingId === source.id ? "提交中" : "同步"}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void handleTest(source)}
                      disabled={!isAdmin || testLoadingId === source.id}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      title={!isAdmin ? "仅 admin 可测试连接" : undefined}
                    >
                      {testLoadingId === source.id ? (
                        <RefreshCw size={12} className="animate-spin" aria-hidden />
                      ) : (
                        <Play size={12} aria-hidden />
                      )}
                      测试
                    </button>
                    <button
                      type="button"
                      onClick={() => setMetadataSource(source)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Settings2 size={12} aria-hidden />
                      元数据
                    </button>
                    {isAdmin && FILE_KINDS.has(source.kind) ? (
                      <label
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        title="替换文件源文件"
                      >
                        <Upload size={12} aria-hidden />
                        替换
                        <input
                          type="file"
                          className="hidden"
                          onChange={(event) => {
                            void handleReplace(source, event.target.files?.[0] ?? null);
                            event.target.value = "";
                          }}
                        />
                      </label>
                    ) : null}
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(source);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={12} aria-hidden />
                        删除
                      </button>
                    ) : null}
                  </>
                }
              >
                <dl className="grid gap-3 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">连接状态</dt>
                    <dd className="mt-1"><StatusBadge status={source.status} /></dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">表数量</dt>
                    <dd className="mt-1 tabular-nums font-semibold text-slate-900">{source.table_count}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">
                      {FILE_KINDS.has(source.kind) ? "文件大小" : "连接主机 / 库"}
                    </dt>
                    <dd className="mt-1 break-all font-medium text-slate-900">
                      {FILE_KINDS.has(source.kind)
                        ? formatBytes(source.size_bytes)
                        : `${String(source.config?.host ?? "—")} / ${String(source.config?.database ?? "—")}`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">最近测试</dt>
                    <dd className="mt-1 font-medium text-slate-900">{formatDate(source.last_tested_at)}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">最近同步</dt>
                    <dd className="mt-1 flex flex-wrap items-center gap-2">
                      {syncById[source.id] ? (
                        <>
                          <StatusBadge
                            status={syncById[source.id].sync_status}
                            label={syncById[source.id].sync_status === "never" ? "未同步" : undefined}
                          />
                          <Link
                            href={`/governance?tab=sync&source=${encodeURIComponent(source.id)}`}
                            title={syncById[source.id].last_run_at ?? "查看同步监控"}
                            className="text-[11px] font-medium text-blue-600 underline-offset-2 hover:underline"
                          >
                            {formatRelativeTime(syncById[source.id].last_run_at)}
                          </Link>
                          <span className="tabular-nums text-[11px] text-slate-400">
                            {syncById[source.id].tables_total} 张表 / {syncById[source.id].rows_total} 行
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </dd>
                  </div>
                </dl>
                {source.last_error ? (
                  <p className="mt-3 break-words rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
                    {source.last_error}
                  </p>
                ) : null}
                {renderTestResult(source)}
              </SectionCard>
            ))}
          </div>
        </div>
      ) : null}

      {!loading && !sourceError && registered.length === 0 ? (
        <EmptyState
          title="尚未接入外部数据源"
          description={
            isAdmin
              ? "点击右上角“新增数据源”，可连接 PostgreSQL / MySQL 或上传 CSV / Excel / SQLite。"
              : "当前仅有内置 SQLite 业务库；新增数据源仅 admin 可操作。"
          }
        />
      ) : null}

      {seedError ? <ErrorAlert message={seedError} onRetry={() => setConfirmOpen(true)} /> : null}
      {seedResult ? (
        <SectionCard
          title="播种结果"
          description={`耗时 ${seedResult.duration_ms} ms · 共 ${seedResult.tables.length} 张表`}
          badge={<StatusBadge status={seedResult.reconciliation?.passed ? "passed" : "failed"} />}
        >
          <DataTable
            columns={[
              { key: "table", label: "表名" },
              { key: "rows", label: "行数", align: "right" },
            ]}
            rows={Object.entries(seedResult.rows).map(([table, rows]) => ({ table, rows }))}
            maxHeight={320}
          />
        </SectionCard>
      ) : null}

      <SourceWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onCreated={loadSources}
      />

      <SourceMetadataPanel
        open={metadataSource !== null}
        source={metadataSource}
        onClose={() => setMetadataSource(null)}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="重新播种数据库？"
        description="将删除并重建 data/finance.db 中的全部表，生成固定种子的 mock 财务数据。已有本体校准与查询审计会被清空；上传的数据源与文件不受影响。操作不可撤销。"
        confirmText="确认重新播种"
        danger
        loading={seedLoading}
        onConfirm={handleSeed}
        onCancel={() => setConfirmOpen(false)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`删除数据源「${deleteTarget?.name ?? ""}」？`}
        description={
          deleteError
            ? `删除失败：${deleteError}`
            : "将删除注册信息与已上传文件，操作不可撤销。内置 SQLite 源不受影响。"
        }
        confirmText="确认删除"
        danger
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
