"use client";

import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

export interface Series {
  key: string; // simple identifier, e.g. "s0"
  label: string;
  color: string; // CSS color or var(--chart-n)
}
type Row = Record<string, string | number | null>;

const config = (series: Series[]): ChartConfig => Object.fromEntries(series.map((s) => [s.key, { label: s.label, color: s.color }]));
const axis = { tickLine: false, axisLine: false, tickMargin: 6 } as const;

const shortLabel = (v: unknown) => {
  const s = String(v);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(5) : /^\d{4}-\d{2}$/.test(s) ? s : s;
};

export function BarsChart({ data, xKey, series, stacked = false, height = 200, label }: { data: Row[]; xKey: string; series: Series[]; stacked?: boolean; height?: number; label: string }) {
  return (
    <ChartContainer config={config(series)} className="aspect-auto w-full" style={{ height }} role="img" aria-label={label}>
      <BarChart data={data} margin={{ left: -12, right: 4, top: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey={xKey} {...axis} tickFormatter={shortLabel} minTickGap={16} />
        <YAxis {...axis} allowDecimals={false} width={44} />
        <ChartTooltip content={<ChartTooltipContent />} />
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} fill={`var(--color-${s.key})`} stackId={stacked ? "a" : undefined} radius={stacked ? 0 : [2, 2, 0, 0]} />
        ))}
      </BarChart>
    </ChartContainer>
  );
}

/** One bar per category, each with its own color (tracks, mastery levels). */
export function CategoryBars({ data, valueLabel, height = 200, max, label }: { data: { name: string; value: number; color: string }[]; valueLabel: string; height?: number; max?: number; label: string }) {
  return (
    <ChartContainer config={{ value: { label: valueLabel, color: "var(--chart-1)" } }} className="aspect-auto w-full" style={{ height }} role="img" aria-label={label}>
      <BarChart data={data} margin={{ left: -12, right: 4, top: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="name" {...axis} interval={0} tickFormatter={(v) => (String(v).length > 10 ? `${String(v).slice(0, 9)}…` : String(v))} />
        <YAxis {...axis} allowDecimals={false} width={44} domain={max ? [0, max] : undefined} />
        <ChartTooltip content={<ChartTooltipContent hideLabel={false} />} />
        <Bar dataKey="value" radius={[2, 2, 0, 0]}>
          {data.map((d) => <Cell key={d.name} fill={d.color} />)}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

export function LinesChart({ data, xKey, series, height = 200, percent = false, label }: { data: Row[]; xKey: string; series: Series[]; height?: number; percent?: boolean; label: string }) {
  return (
    <ChartContainer config={config(series)} className="aspect-auto w-full" style={{ height }} role="img" aria-label={label}>
      <LineChart data={data} margin={{ left: -12, right: 8, top: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey={xKey} {...axis} tickFormatter={shortLabel} minTickGap={24} />
        <YAxis {...axis} allowDecimals={false} width={44} domain={percent ? [0, 100] : undefined} tickFormatter={percent ? (v) => `${v}%` : undefined} />
        <ChartTooltip content={<ChartTooltipContent />} />
        {series.map((s) => (
          <Line key={s.key} dataKey={s.key} type="monotone" stroke={`var(--color-${s.key})`} strokeWidth={2} dot={data.length < 20} connectNulls />
        ))}
      </LineChart>
    </ChartContainer>
  );
}

export function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
      {series.map((s) => (
        <li key={s.key} className="inline-flex items-center gap-1">
          <span aria-hidden className="size-2 rounded-full" style={{ background: s.color }} />
          {s.label}
        </li>
      ))}
    </ul>
  );
}
