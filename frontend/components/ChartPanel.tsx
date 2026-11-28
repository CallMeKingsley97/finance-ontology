"use client";

import { useId } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatNumber } from "@/lib/format";

const COLORS = [
  "#1e3a8a",
  "#059669",
  "#2563eb",
  "#d97706",
  "#7c3aed",
  "#e11d48",
  "#0891b2",
  "#64748b",
];

function compact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 100_000_000) return `${(value / 100_000_000).toFixed(1)}亿`;
  if (abs >= 10_000) return `${(value / 10_000).toFixed(0)}万`;
  return String(Math.round(value * 100) / 100);
}

function formatTooltipVal(value: unknown): string {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return String(value ?? "—");
  const abs = Math.abs(n);
  if (abs >= 100_000_000) return `${formatNumber(n / 100_000_000, 2)} 亿 (${formatNumber(n, 2)})`;
  if (abs >= 10_000) return `${formatNumber(n / 10_000, 2)} 万 (${formatNumber(n, 2)})`;
  return formatNumber(n, 2);
}

const TOOLTIP_STYLE = {
  borderRadius: "0.75rem",
  border: "1px solid #e2e8f0",
  boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.1)",
  fontSize: "12px",
  padding: "8px 12px",
  backgroundColor: "rgba(255, 255, 255, 0.97)",
};

export default function ChartPanel({
  type,
  labels = [],
  series = [],
  height = 280,
  emptyText = "暂无可视化数据",
}: {
  type?: string;
  labels?: string[];
  series?: { name: string; data: number[] }[];
  height?: number;
  emptyText?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const usableSeries = (series ?? []).filter((item) => item && Array.isArray(item.data));
  const chartType = !type || type === "none" ? "none" : type;

  if (chartType === "none" || labels.length === 0 || usableSeries.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-xs text-slate-500"
        style={{ height }}
      >
        {emptyText}
      </div>
    );
  }

  if (chartType === "pie") {
    const pieData = labels.map((name, index) => ({
      name,
      value: Number(usableSeries[0].data[index] ?? 0),
    }));
    return (
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              outerRadius="75%"
              innerRadius="44%"
              paddingAngle={2}
            >
              {pieData.map((entry, index) => (
                <Cell
                  key={`${entry.name}-${index}`}
                  fill={COLORS[index % COLORS.length]}
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={formatTooltipVal} />
            <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  const chartData = labels.map((label, index) => {
    const row: Record<string, string | number> = { label };
    usableSeries.forEach((item) => {
      row[item.name] = Number(item.data[index] ?? 0);
    });
    return row;
  });

  if (chartType === "bar") {
    return (
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#64748b" }}
              axisLine={{ stroke: "#e2e8f0" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={compact}
              tick={{ fontSize: 11, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              width={64}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={formatTooltipVal}
              cursor={{ fill: "rgba(226, 232, 240, 0.35)" }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
            {usableSeries.map((item, index) => (
              <Bar
                key={item.name}
                dataKey={item.name}
                fill={COLORS[index % COLORS.length]}
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            {usableSeries.map((item, index) => {
              const color = COLORS[index % COLORS.length];
              return (
                <linearGradient key={item.name} id={`${uid}-grad-${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={color} stopOpacity={0.01} />
                </linearGradient>
              );
            })}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={{ stroke: "#e2e8f0" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={compact}
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
            width={64}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={formatTooltipVal} />
          <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
          {usableSeries.map((item, index) => {
            const color = COLORS[index % COLORS.length];
            return (
              <Area
                key={item.name}
                type="monotone"
                dataKey={item.name}
                stroke={color}
                strokeWidth={2.2}
                fill={`url(#${uid}-grad-${index})`}
                dot={{ r: 2.5, fill: color, strokeWidth: 0 }}
                activeDot={{ r: 5, stroke: "#ffffff", strokeWidth: 2 }}
              />
            );
          })}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
