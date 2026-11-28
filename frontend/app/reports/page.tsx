"use client";

import { CheckCircle2, FileText, Printer, RefreshCw, ShieldAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import DataTable from "@/components/DataTable";
import EmptyState from "@/components/EmptyState";
import ErrorAlert from "@/components/ErrorAlert";
import LoadingState from "@/components/LoadingState";
import PageHeader from "@/components/PageHeader";
import ReportPackagePanel from "@/components/report-package/ReportPackagePanel";
import ReportSection from "@/components/ReportSection";
import SectionCard from "@/components/SectionCard";
import StatusBadge from "@/components/StatusBadge";
import Tabs, { tabButtonId, tabPanelId } from "@/components/Tabs";
import { useToast } from "@/components/ToastProvider";
import { errorMessage, generateReport, health, reportTemplates, useDemoRole } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { ReportDocument, ReportTemplate } from "@/lib/types";

type Comparison = "yoy" | "mom" | "none";
type ReportMode = "single" | "package";

export default function ReportsPage() {
  const [role] = useDemoRole();
  const { toast } = useToast();
  const canGenerate = role === "admin" || role === "analyst";

  const [mode, setMode] = useState<ReportMode>("single");
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [periods, setPeriods] = useState<{ code: string; label: string }[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [templatesError, setTemplatesError] = useState<string | null>(null);

  const [templateCode, setTemplateCode] = useState("");
  const [period, setPeriod] = useState("");
  const [comparison, setComparison] = useState<Comparison>("yoy");

  const [doc, setDoc] = useState<ReportDocument | null>(null);
  const [generateLoading, setGenerateLoading] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    setTemplatesLoading(true);
    setTemplatesError(null);
    try {
      const data = await reportTemplates();
      setTemplates(data.items);
      let periodOptions = Array.isArray(data.periods) ? data.periods : [];
      if (periodOptions.length === 0) {
        try {
          const info = await health();
          if (info.latest_period) {
            periodOptions = [{ code: info.latest_period, label: info.latest_period }];
          }
        } catch {
          periodOptions = [];
        }
      }
      setPeriods(periodOptions);
      setTemplateCode((current) =>
        current && data.items.some((item) => item.code === current) ? current : data.items[0]?.code ?? "",
      );
      setPeriod((current) =>
        current && periodOptions.some((item) => item.code === current)
          ? current
          : periodOptions[0]?.code ?? "",
      );
    } catch (err) {
      setTemplatesError(errorMessage(err));
      setTemplates([]);
      setPeriods([]);
    } finally {
      setTemplatesLoading(false);
    }
  }, [role]);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const handleGenerate = async () => {
    if (!templateCode || !period) return;
    if (!canGenerate) {
      setGenerateError("当前角色无报告生成权限，请切换到 admin 或 analyst。");
      return;
    }
    setGenerateLoading(true);
    setGenerateError(null);
    try {
      const result = await generateReport({
        template_code: templateCode,
        period,
        comparison,
      });
      setDoc(result);
      toast({
        title: "财务报告已生成",
        description: `${result.title} · 耗时 ${result.meta.duration_ms} ms`,
        tone: result.reconciliation.passed ? "success" : "info",
      });
    } catch (err) {
      setGenerateError(errorMessage(err));
      setDoc(null);
    } finally {
      setGenerateLoading(false);
    }
  };

  const selectedTemplate = templates.find((item) => item.code === templateCode);
  const hasAppendixSection = doc?.sections.some((section) => section.type === "appendix") ?? false;

  return (
    <div className="space-y-6">
      <div className="no-print space-y-4">
        <PageHeader
          icon={FileText}
          title="财务报告中心"
          description="支持「专项分析报告（财务状况 / 损益分析）」与「月度三表报表包（含质量阻断校验与 Excel 导出）」，支持纯净 PDF 打印。"
          notice={
            !canGenerate ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-800">
                当前角色为 <span className="font-mono font-semibold">{role}</span>，报告生成与导出仅{" "}
                <span className="font-mono font-semibold">admin / analyst</span> 可用；你仍可查看模板与已有结果。
              </div>
            ) : null
          }
          actions={
            mode === "single" && doc ? (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer size={14} aria-hidden />
                打印 / 另存 PDF
              </button>
            ) : null
          }
        />

        <Tabs
          idPrefix="reports-mode"
          ariaLabel="报告模式"
          variant="pills"
          value={mode}
          onChange={(next) => setMode(next as ReportMode)}
          items={[
            { value: "single", label: "专项分析报告" },
            { value: "package", label: "月度三表报表包 (Excel)" },
          ]}
        />
      </div>

      {mode === "single" ? (
        <div
          role="tabpanel"
          id={tabPanelId("reports-mode", "single")}
          aria-labelledby={tabButtonId("reports-mode", "single")}
          className="space-y-5"
        >
          <div className="no-print space-y-4">
            {templatesLoading ? <LoadingState text="正在读取报告模板…" /> : null}
            {templatesError ? <ErrorAlert message={templatesError} onRetry={loadTemplates} /> : null}

            {templates.length > 0 ? (
              <SectionCard
                title="选择报告模板与会计期间"
                description={selectedTemplate?.description}
                actions={
                  <button
                    type="button"
                    onClick={() => void handleGenerate()}
                    disabled={generateLoading || !canGenerate || !templateCode || !period}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {generateLoading ? (
                      <RefreshCw size={13} className="animate-spin" aria-hidden />
                    ) : (
                      <FileText size={13} aria-hidden />
                    )}
                    {generateLoading ? "生成中…" : "生成分析报告"}
                  </button>
                }
              >
                <div className="grid gap-3 md:grid-cols-2">
                  {templates.map((template) => {
                    const active = template.code === templateCode;
                    return (
                      <button
                        key={template.code}
                        type="button"
                        onClick={() => setTemplateCode(template.code)}
                        className={[
                          "cursor-pointer rounded-xl border p-4 text-left transition-all",
                          active
                            ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                            : "border-slate-200 bg-slate-50/50 text-slate-700 hover:border-slate-300 hover:bg-white",
                        ].join(" ")}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{template.name}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                              active ? "bg-white/15 text-slate-200" : "bg-slate-200/70 text-slate-500"
                            }`}
                          >
                            {template.code}
                          </span>
                        </div>
                        <p
                          className={`mt-1.5 text-xs leading-relaxed ${
                            active ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          {template.description}
                        </p>
                        <div className={`mt-2 text-[11px] ${active ? "text-blue-300" : "text-slate-400"}`}>
                          包含 {template.sections.length} 个分析章节
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-slate-100 pt-4">
                  <label className="text-xs font-medium text-slate-700">
                    会计期间
                    <select
                      value={period}
                      onChange={(event) => setPeriod(event.target.value)}
                      className="mt-1 block min-w-40 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-500"
                    >
                      {periods.map((item) => (
                        <option key={item.code} value={item.code}>
                          {item.label}（{item.code}）
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-medium text-slate-700">
                    对比基准
                    <select
                      value={comparison}
                      onChange={(event) => setComparison(event.target.value as Comparison)}
                      className="mt-1 block min-w-36 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-500"
                    >
                      <option value="yoy">同比 (YoY)</option>
                      <option value="mom">环比 (MoM)</option>
                      <option value="none">不对比</option>
                    </select>
                  </label>
                </div>
              </SectionCard>
            ) : null}

            {generateError ? <ErrorAlert message={generateError} onRetry={handleGenerate} /> : null}

            {!doc && !generateLoading && !generateError ? (
              <EmptyState
                title="尚未生成专项报告"
                description="选择上方的报告模板、会计期间与对比方式后点击“生成分析报告”。"
              />
            ) : null}
          </div>

          {doc ? (
            <div className="space-y-5">
              {/* Report Document Header */}
              <div className="card overflow-hidden border-slate-200">
                <div className="border-b border-slate-100 bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-5 text-white">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-medium uppercase tracking-wider text-blue-300">
                        Financial Analysis Report
                      </div>
                      <h2 className="mt-1 text-xl font-bold tracking-tight">{doc.title}</h2>
                      <p className="mt-1.5 text-xs text-slate-300">
                        期间 {doc.period.label}（{doc.period.code}） · 对比 {doc.period.comparison ?? "无"} ·
                        生成于 {formatDate(doc.generated_at)} · 角色 {doc.meta.role} · 耗时 {doc.meta.duration_ms} ms
                      </p>
                    </div>
                    <span
                      className={[
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
                        doc.reconciliation.passed
                          ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                          : "border-rose-400/40 bg-rose-500/20 text-rose-200",
                      ].join(" ")}
                    >
                      {doc.reconciliation.passed ? (
                        <CheckCircle2 size={14} aria-hidden />
                      ) : (
                        <ShieldAlert size={14} aria-hidden />
                      )}
                      勾稽校验 {doc.reconciliation.passed ? "通过" : "未通过"}
                    </span>
                  </div>
                </div>

                {doc.warnings && doc.warnings.length > 0 ? (
                  <div className="border-b border-amber-200 bg-amber-50 px-6 py-3 text-xs text-amber-800">
                    {doc.warnings.map((warning, index) => (
                      <div key={index}>{warning}</div>
                    ))}
                  </div>
                ) : null}

                {/* Quick TOC */}
                <div className="no-print flex flex-wrap items-center gap-2 bg-slate-50/80 px-6 py-2.5 text-xs text-slate-500">
                  <span className="font-semibold text-slate-600">章节目录：</span>
                  <a href="#report-reconciliation" className="rounded px-2 py-0.5 hover:bg-white hover:text-slate-900">
                    勾稽校验
                  </a>
                  {doc.sections.map((section) => (
                    <a
                      key={section.key}
                      href={`#report-sec-${section.key}`}
                      className="rounded px-2 py-0.5 hover:bg-white hover:text-slate-900"
                    >
                      {section.title}
                    </a>
                  ))}
                </div>
              </div>

              <div id="report-reconciliation">
                <SectionCard title="财务勾稽校验" description="覆盖资产=负债+权益、流动/非流动拆分与利润表勾稽">
                  <DataTable
                    columns={[
                      { key: "name", label: "校验项" },
                      { key: "left", label: "左侧", align: "right" },
                      { key: "right", label: "右侧", align: "right" },
                      { key: "diff", label: "差异", align: "right" },
                      {
                        key: "passed",
                        label: "结果",
                        align: "center",
                        render: (_row, value) => <StatusBadge status={value ? "passed" : "failed"} />,
                      },
                    ]}
                    rows={(doc.reconciliation.checks ?? []).map((check) => ({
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
                  />
                </SectionCard>
              </div>

              {doc.sections.map((section) => (
                <div key={section.key} id={`report-sec-${section.key}`}>
                  <ReportSection section={section} appendix={doc.appendix} />
                </div>
              ))}

              {!hasAppendixSection ? (
                <ReportSection
                  section={{
                    key: "appendix",
                    title: "附录：指标口径与假设",
                    type: "appendix",
                    data: {
                      metrics: doc.appendix.metrics,
                      assumptions: doc.appendix.assumptions,
                      ontology_version: doc.appendix.ontology_version,
                    },
                  }}
                  appendix={doc.appendix}
                />
              ) : null}

              {(doc.meta.masked_columns ?? []).length > 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                  本报告已掩码列：{(doc.meta.masked_columns ?? []).join("、")}（由后端按角色统一处理）
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        <div
          role="tabpanel"
          id={tabPanelId("reports-mode", "package")}
          aria-labelledby={tabButtonId("reports-mode", "package")}
        >
          <ReportPackagePanel role={role} />
        </div>
      )}
    </div>
  );
}
