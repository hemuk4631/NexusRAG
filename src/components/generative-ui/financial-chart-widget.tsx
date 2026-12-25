"use client";

import * as React from "react";
import { TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FinancialChartWidgetPayload } from "@/types/workspace";

interface FinancialChartWidgetProps {
  payload: FinancialChartWidgetPayload;
}

export const FinancialChartWidget = React.memo(function FinancialChartWidget({
  payload,
}: FinancialChartWidgetProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(
    payload.series.length > 0 ? payload.series.length - 1 : null
  );

  const width = 620;
  const height = 220;
  const padLeft = 46;
  const padRight = 46;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxDollar = React.useMemo(() => {
    const maxVal = Math.max(...payload.series.map((p) => Math.max(p.revenue, p.computeCost)), 100);
    return Math.ceil(maxVal / 200) * 200;
  }, [payload.series]);

  const activePoint =
    hoveredIdx !== null ? payload.series[hoveredIdx] ?? payload.series[0] : payload.series[0];

  const groupWidth = plotW / Math.max(1, payload.series.length);
  const barWidth = Math.min(26, groupWidth * 0.28);

  const marginLinePoints = payload.series
    .map((pt, idx) => {
      const cx = padLeft + groupWidth * idx + groupWidth / 2;
      const cy = padTop + plotH - (pt.marginPct / 100) * plotH;
      return `${cx},${cy}`;
    })
    .join(" ");

  return (
    <section
      aria-label={payload.title}
      className="my-3 overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-foreground">{payload.title}</h4>
            {payload.subtitle ? (
              <p className="text-[11px] text-muted-foreground">{payload.subtitle}</p>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
            Revenue ($K)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
            Compute ($K)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-emerald-500" />
            Margin (%)
          </span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-2 border-b border-border/70 bg-muted/15 px-4 py-2.5 sm:grid-cols-4">
        {payload.highlights.map((item) => (
          <div key={item.label} className="rounded-lg border border-border/70 bg-background/70 px-3 py-1.5">
            <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              {item.label}
            </div>
            <div className="mt-0.5 flex items-baseline justify-between gap-2">
              <span className="font-mono text-sm font-bold text-foreground">{item.value}</span>
              <span
                className={cn(
                  "font-mono text-[11px] font-semibold",
                  item.positive
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-destructive dark:text-red-400"
                )}
              >
                {item.delta}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive SVG Chart */}
      <div className="relative px-3 pt-3 pb-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${payload.title} interactive telemetry chart`}
          className="h-52 w-full select-none overflow-visible"
        >
          {/* Horizontal Gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padTop + plotH - ratio * plotH;
            const dollarTick = Math.round(ratio * maxDollar);
            const pctTick = Math.round(ratio * 100);
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity={0.12}
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-muted-foreground font-mono text-[9px]"
                >
                  ${dollarTick}K
                </text>
                <text
                  x={width - padRight + 6}
                  y={y + 3}
                  textAnchor="start"
                  className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[9px]"
                >
                  {pctTick}%
                </text>
              </g>
            );
          })}

          {/* Grouped Bars + Hover Targets */}
          {payload.series.map((pt, idx) => {
            const groupX = padLeft + idx * groupWidth;
            const centerX = groupX + groupWidth / 2;
            const revH = (pt.revenue / maxDollar) * plotH;
            const costH = (pt.computeCost / maxDollar) * plotH;
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={pt.period}
                onMouseEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
                tabIndex={0}
                role="button"
                aria-label={`${pt.period}: Revenue $${pt.revenue}K, Compute $${pt.computeCost}K, Margin ${pt.marginPct}%`}
                className="cursor-pointer focus:outline-none"
              >
                {isHovered ? (
                  <rect
                    x={groupX + 4}
                    y={padTop}
                    width={groupWidth - 8}
                    height={plotH}
                    rx={6}
                    className="fill-accent/50"
                  />
                ) : null}

                {/* Revenue Bar */}
                <rect
                  x={centerX - barWidth - 2}
                  y={padTop + plotH - revH}
                  width={barWidth}
                  height={revH}
                  rx={3}
                  className="fill-blue-500 transition-opacity"
                  opacity={isHovered ? 1 : 0.85}
                />

                {/* Compute Cost Bar */}
                <rect
                  x={centerX + 2}
                  y={padTop + plotH - costH}
                  width={barWidth}
                  height={costH}
                  rx={3}
                  className="fill-amber-500 transition-opacity"
                  opacity={isHovered ? 1 : 0.85}
                />

                <text
                  x={centerX}
                  y={height - 10}
                  textAnchor="middle"
                  className={cn(
                    "font-mono text-[10px]",
                    isHovered ? "fill-foreground font-semibold" : "fill-muted-foreground"
                  )}
                >
                  {pt.period}
                </text>
              </g>
            );
          })}

          {/* Margin % Line */}
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={marginLinePoints}
          />
          {payload.series.map((pt, idx) => {
            const cx = padLeft + groupWidth * idx + groupWidth / 2;
            const cy = padTop + plotH - (pt.marginPct / 100) * plotH;
            const isHovered = hoveredIdx === idx;
            return (
              <circle
                key={`dot-${pt.period}`}
                cx={cx}
                cy={cy}
                r={isHovered ? 5 : 3.5}
                className="fill-emerald-500 stroke-background"
                strokeWidth={1.5}
              />
            );
          })}
        </svg>

        {/* Active Point Telemetry Bar */}
        {activePoint ? (
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/30 px-3 py-1.5 font-mono text-[11px]">
            <span className="font-semibold text-foreground">{activePoint.period}</span>
            <span className="text-blue-600 dark:text-blue-400">
              Revenue: ${activePoint.revenue}K
            </span>
            <span className="text-amber-600 dark:text-amber-400">
              Compute: ${activePoint.computeCost}K
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">
              Margin: {activePoint.marginPct}%
            </span>
            <span className="text-muted-foreground">
              Queries: {activePoint.ragQueriesK.toLocaleString()}K
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
});
