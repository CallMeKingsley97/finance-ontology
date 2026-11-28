"use client";

import { Eye, LineChart, Lock, Shield, ShieldAlert, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import DataTable from "@/components/DataTable";
import EmptyState from "@/components/EmptyState";
import ErrorAlert from "@/components/ErrorAlert";
import LoadingState from "@/components/LoadingState";
import PageHeader from "@/components/PageHeader";
import SectionCard from "@/components/SectionCard";
import SensitiveBadge from "@/components/SensitiveBadge";
import StatusBadge from "@/components/StatusBadge";
import {
  errorMessage,
  metadataTable,
  securityAudit,
  securityPolicies,
  securityRoles,
  useDemoRole,
} from "@/lib/api";
import { formatDate } from "@/lib/format";
import type {
  AuditItem,
  Role,
  SecurityPolicy,
  SecurityRole,
  TableDetail,
} from "@/lib/types";

const PREVIEW_ROLES: Role[] = ["admin", "analyst", "viewer"];

const ROLE_META: Record<
  Role,
  { accent: string; badge: string; icon: typeof ShieldCheck }
> = {
  admin: {
    accent: "border-slate-900/20 bg-slate-900 text-white",
    badge: "border-slate-200 bg-slate-100 text-slate-800",
    icon: ShieldCheck,
  },
  analyst: {
    accent: "border-blue-200 bg-blue-600 text-white",
    badge: "border-blue-200 bg-blue-50 text-blue-700",
    icon: LineChart,
  },
  viewer: {
    accent: "border-amber-200 bg-amber-600 text-white",
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    icon: Eye,
  },
};

function maskingText(masking: Record<string, string> | string | undefined): string {
  if (!masking) return "—";
  if (typeof masking === "string") return masking;
  return PREVIEW_ROLES.map((role) => `${role}: ${masking[role] ?? "—"}`).join("；");
}

export default function SecurityPage() {
  const [role] = useDemoRole();

  const [roles, setRoles] = useState<SecurityRole[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesError, setRolesError] = useState<string | null>(null);

  const [policy, setPolicy] = useState<SecurityPolicy | null>(null);
  const [policyLoading, setPolicyLoading] = useState(true);
  const [policyError, setPolicyError] = useState<string | null>(null);

  const [auditRole, setAuditRole] = useState("all");
  const [auditLimit, setAuditLimit] = useState(20);
  const [audit, setAudit] = useState<AuditItem[]>([]);
  const [auditLoading, setAuditLoading] = useState(true);
  const [auditError, setAuditError] = useState<string | null>(null);

  const [preview, setPreview] = useState<Partial<Record<Role, TableDetail | null>>>({});
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const loadRoles = useCallback(async () => {
    setRolesLoading(true);
    setRolesError(null);
    try {
      const data = await securityRoles();
      setRoles(data.items);
    } catch (err) {
      setRolesError(errorMessage(err));
      setRoles([]);
    } finally {
      setRolesLoading(false);
    }
  }, [role]);

  const loadPolicies = useCallback(async () => {
    setPolicyLoading(true);
    setPolicyError(null);
    try {
      setPolicy(await securityPolicies());
    } catch (err) {
      setPolicyError(errorMessage(err));
      setPolicy(null);
    } finally {
      setPolicyLoading(false);
    }
  }, [role]);

  const loadAudit = useCallback(async () => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const data = await securityAudit({
        role: auditRole === "all" ? undefined : auditRole,
        limit: auditLimit,
      });
      setAudit(data.items);
    } catch (err) {
      setAuditError(errorMessage(err));
      setAudit([]);
    } finally {
      setAuditLoading(false);
    }
  }, [role, auditRole, auditLimit]);

  const loadPreview = useCallback(async () => {
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      const results = await Promise.all(
        PREVIEW_ROLES.map(async (previewRole) => {
          const detail = await metadataTable("dim_customer", previewRole);
          return [previewRole, detail] as const;
        }),
      );
      const next: Partial<Record<Role, TableDetail | null>> = {};
      results.forEach(([previewRole, detail]) => {
        next[previewRole] = detail;
      });
      setPreview(next);
    } catch (err) {
      setPreviewError(errorMessage(err));
      setPreview({});
    } finally {
      setPreviewLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRoles();
    void loadPolicies();
  }, [loadRoles, loadPolicies]);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview, role]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Shield}
        title="安全与脱敏中心"
        description="基于 X-Demo-Role 演示三角色分级脱敏机制：admin 显示原值、analyst 部分掩码、viewer 完全掩码；所有问数全量留痕审计。"
        notice={
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-600" aria-hidden />
            <div>
              <div className="font-semibold text-amber-900">演示用脱敏边界声明（非生产安全控制）</div>
              <p className="mt-1 leading-relaxed text-amber-700">
                当前角色通过请求头 <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">X-Demo-Role</code>{" "}
                传递，无正式登录认证；直接读取本地 SQLite 文件可绕过掩码。生产环境需接入统一认证、RBAC 与字段级访问控制。
              </p>
            </div>
          </div>
        }
      />

      {/* 角色能力对比卡片 */}
      <SectionCard title="角色能力矩阵" description="各演示角色的数据权限范围与脱敏策略">
        {rolesLoading ? <LoadingState text="正在读取角色…" /> : null}
        {rolesError ? <ErrorAlert message={rolesError} onRetry={loadRoles} /> : null}
        {!rolesLoading && !rolesError && roles.length === 0 ? <EmptyState title="暂无角色定义" /> : null}
        {roles.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-3">
            {roles.map((item) => {
              const code = item.code as Role;
              const meta = ROLE_META[code] ?? ROLE_META.viewer;
              const Icon = meta.icon;
              const isCurrent = role === item.code;
              return (
                <div
                  key={item.code}
                  className={[
                    "rounded-2xl border p-4 transition-all",
                    isCurrent
                      ? "border-slate-900 bg-slate-50/70 shadow-xs"
                      : "border-slate-200 bg-white",
                  ].join(" ")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${meta.accent}`}>
                        <Icon size={15} aria-hidden />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{item.name}</span>
                          <span className="font-mono text-[11px] text-slate-400">{item.code}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">{item.masking}</div>
                      </div>
                    </div>
                    {isCurrent ? (
                      <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                        当前角色
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{item.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(item.permissions ?? []).map((perm) => (
                      <span
                        key={perm}
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${meta.badge}`}
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </SectionCard>

      {/* 敏感列与掩码规则 */}
      <SectionCard title="敏感列与脱敏规则" description="所有敏感字段统一在后端 mask_rows 层完成掩码">
        {policyLoading ? <LoadingState text="正在读取安全策略…" /> : null}
        {policyError ? <ErrorAlert message={policyError} onRetry={loadPolicies} /> : null}
        {policy ? (
          <>
            <DataTable
              columns={[
                {
                  key: "table",
                  label: "表名",
                  render: (_row, value) => (
                    <span className="font-mono font-medium text-slate-900">{String(value ?? "")}</span>
                  ),
                },
                {
                  key: "column",
                  label: "敏感列",
                  render: (_row, value) => (
                    <span className="font-mono text-slate-700">{String(value ?? "")}</span>
                  ),
                },
                {
                  key: "classification",
                  label: "敏感分级",
                  render: (_row, value) => <SensitiveBadge classification={String(value ?? "")} />,
                },
                { key: "description", label: "字段说明" },
                {
                  key: "masking",
                  label: "三角色掩码规则 (admin / analyst / viewer)",
                  render: (_row, value) => (
                    <span className="font-mono text-[11px] text-slate-600">
                      {maskingText(value as Record<string, string>)}
                    </span>
                  ),
                },
              ]}
              rows={policy.sensitive_columns.map((item) => ({ ...item }))}
              emptyText="没有配置敏感列"
            />
            {policy.audit_fields.length > 0 ? (
              <p className="mt-3 text-[11px] text-slate-500">
                审计留痕字段：{policy.audit_fields.join("、")}
              </p>
            ) : null}
          </>
        ) : null}
      </SectionCard>

      {/* 实时脱敏预览 */}
      <SectionCard
        title="实时三角色脱敏对比预览"
        description="同屏以 admin / analyst / viewer 三种角色请求 dim_customer，实时比对 phone 与 bank_account 掩码效果"
      >
        {previewLoading ? <LoadingState text="正在获取三角色样本…" /> : null}
        {previewError ? <ErrorAlert message={previewError} onRetry={loadPreview} /> : null}
        {!previewLoading && !previewError ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {PREVIEW_ROLES.map((previewRole) => {
              const detail = preview[previewRole];
              const meta = ROLE_META[previewRole];
              return (
                <div key={previewRole} className="rounded-2xl border border-slate-200 bg-slate-50/40 p-3.5">
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${meta.badge}`}
                    >
                      <Lock size={11} aria-hidden />
                      {previewRole}
                    </span>
                    <span className="tabular-nums text-[11px] text-slate-400">
                      {detail ? `${detail.sample_rows.length} 行样本` : "无数据"}
                    </span>
                  </div>
                  {detail ? (
                    <DataTable
                      columns={[
                        { key: "customer_name", label: "客户" },
                        { key: "phone", label: "手机号" },
                        { key: "bank_account", label: "银行账号" },
                      ]}
                      rows={detail.sample_rows.slice(0, 5)}
                      sensitiveColumns={["phone", "bank_account"]}
                      emptyText="无样本行"
                    />
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-8 text-center text-xs text-slate-500">
                      数据库未播种或无样本
                    </div>
                  )}
                  {detail?.masked_columns?.length ? (
                    <p className="mt-2.5 text-[11px] text-slate-500">
                      后端已掩码：<span className="font-mono">{(detail.masked_columns ?? []).join("、")}</span>
                    </p>
                  ) : (
                    <p className="mt-2.5 text-[11px] text-emerald-700">明文可见（无掩码列）</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </SectionCard>

      {/* 查询审计 */}
      <SectionCard
        title="自然语言问数审计日志"
        description="每次问数（含不可回答与执行失败）均自动留痕，不记录敏感原值"
        actions={
          <div className="flex items-center gap-2">
            <select
              value={auditRole}
              onChange={(event) => setAuditRole(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="all">全部角色</option>
              <option value="admin">admin</option>
              <option value="analyst">analyst</option>
              <option value="viewer">viewer</option>
            </select>
            <select
              value={auditLimit}
              onChange={(event) => setAuditLimit(Number(event.target.value))}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-blue-500"
            >
              <option value={20}>20 条</option>
              <option value={50}>50 条</option>
              <option value={100}>100 条</option>
            </select>
          </div>
        }
      >
        {auditLoading ? <LoadingState text="正在读取审计日志…" /> : null}
        {auditError ? <ErrorAlert message={auditError} onRetry={loadAudit} /> : null}
        {!auditLoading && !auditError ? (
          <DataTable
            columns={[
              { key: "created_at", label: "时间", render: (_row, value) => formatDate(value) },
              { key: "question", label: "问题" },
              { key: "intent", label: "意图" },
              {
                key: "role",
                label: "角色",
                render: (_row, value) => (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
                    {String(value ?? "")}
                  </span>
                ),
              },
              {
                key: "status",
                label: "状态",
                align: "center",
                render: (_row, value) => <StatusBadge status={String(value)} />,
              },
              { key: "row_count", label: "行数", align: "right" },
              {
                key: "masked_columns",
                label: "掩码列",
                render: (_row, value) =>
                  Array.isArray(value) && value.length ? (
                    <span className="font-mono text-[11px] text-amber-700">{value.join("、")}</span>
                  ) : (
                    "—"
                  ),
              },
              { key: "duration_ms", label: "耗时(ms)", align: "right" },
              {
                key: "sql_preview",
                label: "SQL 预览",
                render: (_row, value) => (
                  <code
                    className="block max-w-xs truncate font-mono text-[10px] text-slate-500"
                    title={String(value ?? "")}
                  >
                    {String(value ?? "—")}
                  </code>
                ),
              },
            ]}
            rows={audit.map((item) => ({ ...item }))}
            emptyText="暂无审计记录；在问数页发起提问后会生成"
            maxHeight={420}
          />
        ) : null}
      </SectionCard>
    </div>
  );
}
