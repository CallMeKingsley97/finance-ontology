"use client";

import { KeyRound, Lock, RefreshCw, Search, Table2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import DataTable from "@/components/DataTable";
import EmptyState from "@/components/EmptyState";
import ErrorAlert from "@/components/ErrorAlert";
import LoadingState from "@/components/LoadingState";
import PageHeader from "@/components/PageHeader";
import SectionCard from "@/components/SectionCard";
import SensitiveBadge from "@/components/SensitiveBadge";
import Tabs, { tabButtonId, tabPanelId } from "@/components/Tabs";
import { errorMessage, metadataTable, metadataTables, useDemoRole } from "@/lib/api";
import type { TableDetail, TableSummary } from "@/lib/types";

type DetailTab = "columns" | "keys" | "samples";

export default function MetadataPage() {
  const [role] = useDemoRole();
  const [tables, setTables] = useState<TableSummary[]>([]);
  const [tablesLoading, setTablesLoading] = useState(true);
  const [tablesError, setTablesError] = useState<string | null>(null);
  const [tableFilter, setTableFilter] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<TableDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailRefresh, setDetailRefresh] = useState(0);
  const [detailTab, setDetailTab] = useState<DetailTab>("columns");

  const loadTables = useCallback(async () => {
    setTablesLoading(true);
    setTablesError(null);
    try {
      const data = await metadataTables();
      setTables(data.items);
      setSelected((current) => {
        if (current && data.items.some((item) => item.name === current)) return current;
        return data.items[0]?.name ?? null;
      });
    } catch (err) {
      setTablesError(errorMessage(err));
      setTables([]);
    } finally {
      setTablesLoading(false);
    }
  }, [role]);

  useEffect(() => {
    void loadTables();
  }, [loadTables]);

  useEffect(() => {
    if (!selected) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    setDetailError(null);
    metadataTable(selected)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setDetailError(errorMessage(err));
          setDetail(null);
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selected, role, detailRefresh]);

  const filteredTables = useMemo(() => {
    const q = tableFilter.trim().toLowerCase();
    if (!q) return tables;
    return tables.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q),
    );
  }, [tables, tableFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Table2}
        title="元数据浏览器"
        description="浏览业务表字段结构、主外键与索引关系，并按当前演示角色查看统一掩码后的样本数据。"
      />

      {tablesLoading ? <LoadingState text="正在读取业务表清单…" /> : null}
      {tablesError ? <ErrorAlert message={tablesError} onRetry={loadTables} /> : null}

      {!tablesLoading && !tablesError && tables.length === 0 ? (
        <EmptyState
          title="没有可展示的业务表"
          description="数据库可能尚未播种，请前往数据源页面重新播种。"
        />
      ) : null}

      {tables.length > 0 ? (
        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <SectionCard
            title="业务表清单"
            description={`共 ${tables.length} 张`}
            className="h-fit lg:sticky lg:top-20"
          >
            <div className="relative mb-3">
              <Search
                size={13}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                value={tableFilter}
                onChange={(event) => setTableFilter(event.target.value)}
                placeholder="筛选表名或说明…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="max-h-[60vh] space-y-1 overflow-y-auto pr-0.5">
              {filteredTables.map((table) => {
                const active = table.name === selected;
                const hasSensitive = (table.sensitive_columns ?? []).length > 0;
                return (
                  <button
                    key={table.name}
                    type="button"
                    onClick={() => setSelected(table.name)}
                    className={[
                      "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-all",
                      active
                        ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                        : "border-transparent bg-slate-50/60 text-slate-700 hover:border-slate-200 hover:bg-white",
                    ].join(" ")}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <Table2
                          size={13}
                          aria-hidden
                          className={active ? "shrink-0 text-blue-300" : "shrink-0 text-slate-400"}
                        />
                        <span className="truncate font-mono font-semibold">{table.name}</span>
                        {hasSensitive ? (
                          <Lock
                            size={11}
                            className={active ? "shrink-0 text-amber-300" : "shrink-0 text-amber-500"}
                            aria-label="包含敏感列"
                          />
                        ) : null}
                      </span>
                      {table.description ? (
                        <span
                          className={`mt-0.5 block truncate pl-5 text-[11px] ${
                            active ? "text-slate-300" : "text-slate-400"
                          }`}
                        >
                          {table.description}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={`tabular-nums rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                        active ? "bg-white/15 text-slate-100" : "bg-slate-200/60 text-slate-600"
                      }`}
                    >
                      {table.row_count}
                    </span>
                  </button>
                );
              })}
              {filteredTables.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">未匹配到业务表</div>
              ) : null}
            </div>
          </SectionCard>

          <div className="min-w-0 space-y-5">
            {detailLoading ? <LoadingState text="正在读取表详情…" /> : null}
            {detailError ? (
              <ErrorAlert message={detailError} onRetry={() => setDetailRefresh((value) => value + 1)} />
            ) : null}
            {!detailLoading && !detailError && !detail ? (
              <EmptyState title="请选择左侧业务表" />
            ) : null}

            {detail ? (
              <SectionCard
                title={detail.name}
                description={detail.description || "业务表元数据与样本数据"}
                badge={
                  <span className="tabular-nums rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {detail.row_count} 行 · {detail.columns.length} 列 · {detail.foreign_keys.length} 外键 ·{" "}
                    {detail.indexes.length} 索引
                  </span>
                }
                actions={
                  <button
                    type="button"
                    onClick={() => setDetailRefresh((value) => value + 1)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw size={13} aria-hidden />
                    刷新
                  </button>
                }
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <Tabs
                    idPrefix="metadata-detail"
                    ariaLabel="表元数据详情视图"
                    variant="pills"
                    value={detailTab}
                    onChange={(next) => setDetailTab(next as DetailTab)}
                    items={[
                      { value: "columns", label: "列结构", badge: detail.columns.length },
                      {
                        value: "keys",
                        label: "外键与索引",
                        badge: detail.foreign_keys.length + detail.indexes.length,
                      },
                      { value: "samples", label: "脱敏样本", badge: detail.sample_rows.length },
                    ]}
                  />
                  {(detail.masked_columns ?? []).length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
                      <KeyRound size={11} aria-hidden />
                      角色 {role} 已掩码：{(detail.masked_columns ?? []).join("、")}
                    </span>
                  ) : null}
                </div>

                {detailTab === "columns" ? (
                  <div
                    role="tabpanel"
                    id={tabPanelId("metadata-detail", "columns")}
                    aria-labelledby={tabButtonId("metadata-detail", "columns")}
                  >
                    <DataTable
                      columns={[
                        {
                          key: "name",
                          label: "列名",
                          render: (_row, value) => (
                            <span className="font-mono font-medium text-slate-900">{String(value ?? "")}</span>
                          ),
                        },
                        {
                          key: "type",
                          label: "类型",
                          render: (_row, value) => (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                              {String(value ?? "")}
                            </span>
                          ),
                        },
                        {
                          key: "pk",
                          label: "主键",
                          align: "center",
                          render: (_row, value) =>
                            value ? (
                              <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-700">
                                PK
                              </span>
                            ) : (
                              "—"
                            ),
                        },
                        {
                          key: "notnull",
                          label: "非空",
                          align: "center",
                          render: (_row, value) => (value ? "是" : "—"),
                        },
                        { key: "default", label: "默认值" },
                        {
                          key: "is_sensitive",
                          label: "敏感级别",
                          align: "center",
                          render: (row, value) =>
                            value ? (
                              <SensitiveBadge classification={String(row.classification ?? "")} />
                            ) : (
                              "—"
                            ),
                        },
                        {
                          key: "sample_masked",
                          label: "脱敏示例",
                          render: (row, value) => {
                            if (!row.is_sensitive) return "—";
                            if (role !== "admin") {
                              return <span className="text-slate-400">见「脱敏样本」页签</span>;
                            }
                            return <span className="font-mono text-slate-700">{String(value ?? "—")}</span>;
                          },
                        },
                        { key: "description", label: "业务说明" },
                      ]}
                      rows={detail.columns.map((column) => ({ ...column }))}
                      sensitiveColumns={detail.masked_columns ?? []}
                      maxHeight={480}
                    />
                  </div>
                ) : null}

                {detailTab === "keys" ? (
                  <div
                    role="tabpanel"
                    id={tabPanelId("metadata-detail", "keys")}
                    aria-labelledby={tabButtonId("metadata-detail", "keys")}
                    className="grid gap-5 xl:grid-cols-2"
                  >
                    <div>
                      <h3 className="mb-2 text-xs font-semibold text-slate-700">
                        外键关联（PRAGMA foreign_key_list）
                      </h3>
                      <DataTable
                        columns={[
                          { key: "from_column", label: "本表列" },
                          { key: "to_table", label: "引用表" },
                          { key: "to_column", label: "引用列" },
                        ]}
                        rows={detail.foreign_keys.map((fk) => ({ ...fk }))}
                        emptyText="无外键定义"
                      />
                    </div>
                    <div>
                      <h3 className="mb-2 text-xs font-semibold text-slate-700">
                        索引清单（PRAGMA index_list）
                      </h3>
                      <DataTable
                        columns={[
                          { key: "name", label: "索引名" },
                          {
                            key: "unique",
                            label: "唯一索引",
                            align: "center",
                            render: (_row, value) => (value ? "是" : "否"),
                          },
                          {
                            key: "columns",
                            label: "包含列",
                            render: (_row, value) => (Array.isArray(value) ? value.join(", ") : "—"),
                          },
                        ]}
                        rows={detail.indexes.map((index) => ({ ...index }))}
                        emptyText="无索引定义"
                      />
                    </div>
                  </div>
                ) : null}

                {detailTab === "samples" ? (
                  <div
                    role="tabpanel"
                    id={tabPanelId("metadata-detail", "samples")}
                    aria-labelledby={tabButtonId("metadata-detail", "samples")}
                  >
                    <DataTable
                      columns={detail.columns.map((column) => ({
                        key: column.name,
                        label: column.name,
                        align:
                          typeof column.type === "string" && /int|real|numeric|decimal/i.test(column.type)
                            ? "right"
                            : "left",
                      }))}
                      rows={detail.sample_rows}
                      sensitiveColumns={detail.masked_columns ?? []}
                      emptyText="暂无样本数据"
                      maxHeight={460}
                    />
                  </div>
                ) : null}
              </SectionCard>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
