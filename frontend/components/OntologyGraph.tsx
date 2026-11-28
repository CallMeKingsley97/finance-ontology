"use client";

import { useMemo, useState } from "react";

import type { Relation, Term } from "@/lib/types";

interface NodePos {
  term: Term;
  x: number;
  y: number;
  color: string;
  bg: string;
  border: string;
  categoryLabel: string;
}

const CATEGORY_STYLE: Record<string, { color: string; bg: string; border: string; label: string }> = {
  table: { color: "#1e3a8a", bg: "#eff6ff", border: "#93c5fd", label: "业务表" },
  metric: { color: "#065f46", bg: "#ecfdf5", border: "#6ee7b7", label: "指标" },
  sensitive: { color: "#92400e", bg: "#fffbeb", border: "#fcd34d", label: "敏感" },
};

export default function OntologyGraph({
  terms,
  relations,
  selectedTermId,
  onSelectTerm,
}: {
  terms: Term[];
  relations: Relation[];
  selectedTermId: number | null;
  onSelectTerm: (termId: number) => void;
}) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const visibleTerms = useMemo(() => {
    if (categoryFilter === "all") return terms;
    return terms.filter((item) => item.category === categoryFilter);
  }, [terms, categoryFilter]);

  const { nodes, edges, width, height } = useMemo(() => {
    const groups: Record<string, Term[]> = {
      table: [],
      metric: [],
      sensitive: [],
      other: [],
    };
    visibleTerms.forEach((term) => {
      if (term.category === "table" || term.category === "metric" || term.category === "sensitive") {
        groups[term.category].push(term);
      } else {
        groups.other.push(term);
      }
    });

    const columns = [
      { key: "table", x: 150, items: groups.table },
      { key: "metric", x: 520, items: [...groups.metric, ...groups.other] },
      { key: "sensitive", x: 870, items: groups.sensitive },
    ].filter((col) => col.items.length > 0);

    const maxRows = Math.max(4, ...columns.map((c) => c.items.length));
    const rowGap = 54;
    const padY = 54;
    const h = Math.max(420, padY * 2 + (maxRows - 1) * rowGap);
    const w = 1040;

    const nodeList: NodePos[] = [];
    const byName = new Map<string, NodePos>();
    const byCode = new Map<string, NodePos>();

    columns.forEach((col, colIdx) => {
      const colX =
        columns.length === 1
          ? w / 2
          : columns.length === 2
            ? colIdx === 0
              ? 280
              : 760
            : col.x;
      const totalH = (col.items.length - 1) * rowGap;
      const startY = (h - totalH) / 2;
      col.items.forEach((term, idx) => {
        const st = CATEGORY_STYLE[term.category] ?? {
          color: "#334155",
          bg: "#f8fafc",
          border: "#cbd5e1",
          label: term.category,
        };
        const pos: NodePos = {
          term,
          x: colX,
          y: startY + idx * rowGap,
          color: st.color,
          bg: st.bg,
          border: st.border,
          categoryLabel: st.label,
        };
        nodeList.push(pos);
        byName.set(term.name, pos);
        byName.set(term.display_name, pos);
        byCode.set(term.term_code, pos);
      });
    });

    const edgeList = relations
      .map((rel) => {
        const from =
          (rel.from_term_code ? byCode.get(rel.from_term_code) : undefined) ??
          byName.get(rel.from_term) ??
          byCode.get(rel.from_term);
        const to =
          (rel.to_term_code ? byCode.get(rel.to_term_code) : undefined) ??
          byName.get(rel.to_term) ??
          byCode.get(rel.to_term);
        if (!from || !to) return null;
        return { rel, from, to };
      })
      .filter((item): item is { rel: Relation; from: NodePos; to: NodePos } => item !== null);

    return { nodes: nodeList, edges: edgeList, width: w, height: h };
  }, [visibleTerms, relations]);

  const focusId = hoveredId ?? selectedTermId;
  const connectedIds = useMemo(() => {
    const set = new Set<number>();
    if (focusId === null) return set;
    set.add(focusId);
    edges.forEach(({ from, to }) => {
      if (from.term.term_id === focusId) set.add(to.term.term_id);
      if (to.term.term_id === focusId) set.add(from.term.term_id);
    });
    return set;
  }, [focusId, edges]);

  if (terms.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-12 text-center text-xs text-slate-500">
        暂无术语与关系数据，请先点击右上角「生成本体」。
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: "all", label: `全部节点 (${terms.length})` },
            { value: "table", label: "业务表" },
            { value: "metric", label: "指标" },
            { value: "sensitive", label: "敏感概念" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setCategoryFilter(opt.value)}
              className={[
                "cursor-pointer rounded-full border px-3 py-1 font-medium transition-colors",
                categoryFilter === opt.value
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
              ].join(" ")}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> 业务表
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> 指标
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> 敏感
          </span>
          <span className="hidden sm:inline text-slate-400">· 点击任意节点查看详情并高亮关联</span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50/50 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto min-w-[780px] w-full select-none"
          role="img"
          aria-label="财务本体语义关系图谱"
        >
          <defs>
            <marker
              id="arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
            </marker>
            <marker
              id="arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
            </marker>
          </defs>

          {/* Column Headers */}
          <text x={150} y={24} textAnchor="middle" className="fill-slate-400 text-[11px] font-semibold">
            业务实体表 (Table)
          </text>
          <text x={520} y={24} textAnchor="middle" className="fill-slate-400 text-[11px] font-semibold">
            财务指标术语 (Metric)
          </text>
          <text x={870} y={24} textAnchor="middle" className="fill-slate-400 text-[11px] font-semibold">
            敏感合规术语 (Sensitive)
          </text>

          {/* Edges */}
          {edges.map(({ rel, from, to }) => {
            const isHighlighted =
              focusId !== null &&
              (from.term.term_id === focusId || to.term.term_id === focusId);
            const dimmed = focusId !== null && !isHighlighted;
            const sameCol = Math.abs(from.x - to.x) < 10;
            const sx = from.x + (from.x < to.x ? 92 : from.x > to.x ? -92 : 92);
            const tx = to.x + (from.x < to.x ? -92 : from.x > to.x ? 92 : 92);
            const cx1 = sameCol ? from.x + 160 : (sx + tx) / 2;
            const cx2 = sameCol ? to.x + 160 : (sx + tx) / 2;
            const d = `M ${sx} ${from.y} C ${cx1} ${from.y}, ${cx2} ${to.y}, ${tx} ${to.y}`;
            const midX = sameCol ? sx + 70 : (sx + tx) / 2;
            const midY = (from.y + to.y) / 2;
            return (
              <g key={rel.relation_id} style={{ opacity: dimmed ? 0.16 : isHighlighted ? 1 : 0.55 }}>
                <path
                  d={d}
                  fill="none"
                  stroke={isHighlighted ? "#2563eb" : "#94a3b8"}
                  strokeWidth={isHighlighted ? 2 : 1.25}
                  strokeDasharray={rel.relation_type === "semantic" ? "4 3" : undefined}
                  markerEnd={isHighlighted ? "url(#arrow-active)" : "url(#arrow-muted)"}
                />
                {isHighlighted ? (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x={-34}
                      y={-9}
                      width={68}
                      height={18}
                      rx={9}
                      fill="#eff6ff"
                      stroke="#93c5fd"
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="fill-blue-700 text-[9px] font-medium"
                    >
                      {rel.relation_type}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const isSelected = selectedTermId === node.term.term_id;
            const isConnected = focusId !== null && connectedIds.has(node.term.term_id);
            const dimmed = focusId !== null && !isConnected;
            return (
              <g
                key={node.term.term_id}
                transform={`translate(${node.x}, ${node.y})`}
                onMouseEnter={() => setHoveredId(node.term.term_id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelectTerm(node.term.term_id)}
                className="cursor-pointer transition-opacity"
                style={{ opacity: dimmed ? 0.3 : 1 }}
              >
                <rect
                  x={-92}
                  y={-18}
                  width={184}
                  height={36}
                  rx={10}
                  fill={isSelected ? "#0f172a" : node.bg}
                  stroke={isSelected ? "#0f172a" : isConnected ? "#2563eb" : node.border}
                  strokeWidth={isSelected || isConnected ? 2 : 1.2}
                />
                <circle
                  cx={-76}
                  cy={0}
                  r={4}
                  fill={node.term.certified ? "#10b981" : "#f59e0b"}
                />
                <text
                  x={-64}
                  y={-2}
                  className="text-[11px] font-semibold"
                  fill={isSelected ? "#ffffff" : "#0f172a"}
                >
                  {node.term.display_name.slice(0, 12)}
                </text>
                <text
                  x={-64}
                  y={11}
                  className="font-mono text-[9px]"
                  fill={isSelected ? "#cbd5e1" : "#64748b"}
                >
                  {node.term.term_code.slice(0, 20)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
