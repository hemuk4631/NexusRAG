"use client";

import * as React from "react";
import { SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ImageComparisonWidgetPayload } from "@/types/workspace";

interface ImageComparisonWidgetProps {
  payload: ImageComparisonWidgetPayload;
}

export const ImageComparisonWidget = React.memo(function ImageComparisonWidget({
  payload,
}: ImageComparisonWidgetProps) {
  const [splitPct, setSplitPct] = React.useState(52);

  return (
    <section
      aria-label={payload.title}
      className="my-3 overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          <div>
            <h4 className="text-sm font-semibold text-foreground">{payload.title}</h4>
            {payload.subtitle ? (
              <p className="text-[11px] text-muted-foreground">{payload.subtitle}</p>
            ) : null}
          </div>
        </div>
        <Badge variant="outline" className="font-mono">
          Split {splitPct}%
        </Badge>
      </div>

      <div className="p-4">
        <div className="relative h-52 w-full overflow-hidden rounded-lg border border-border bg-background">
          {/* Right / After Layer */}
          <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-br from-emerald-500/15 via-sky-500/10 to-background p-4">
            <div className="flex justify-end">
              <Badge variant="success">{payload.afterLabel}</Badge>
            </div>
            <div className="ml-auto grid w-1/2 grid-cols-1 gap-1.5 text-right">
              {payload.afterMetrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded border border-emerald-500/30 bg-card/90 px-2.5 py-1 text-xs"
                >
                  <span className="text-muted-foreground">{m.label}: </span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {m.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Left / Before Clipped Layer */}
          <div
            style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
            className="absolute inset-0 flex flex-col justify-between bg-gradient-to-br from-amber-500/15 via-rose-500/10 to-background p-4"
          >
            <div className="flex justify-start">
              <Badge variant="warning">{payload.beforeLabel}</Badge>
            </div>
            <div className="grid w-1/2 grid-cols-1 gap-1.5 text-left">
              {payload.beforeMetrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded border border-amber-500/30 bg-card/90 px-2.5 py-1 text-xs"
                >
                  <span className="text-muted-foreground">{m.label}: </span>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                    {m.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Divider Bar */}
          <div
            aria-hidden="true"
            style={{ left: `${splitPct}%` }}
            className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-primary shadow"
          />
        </div>

        <div className="mt-3 flex items-center gap-3">
          <span className="text-[11px] font-medium text-muted-foreground">
            {payload.beforeLabel}
          </span>
          <input
            type="range"
            min={10}
            max={90}
            value={splitPct}
            onChange={(e) => setSplitPct(Number(e.target.value))}
            aria-label="Adjust architecture comparison split slider"
            className="h-1.5 flex-1 cursor-pointer accent-primary"
          />
          <span className="text-[11px] font-medium text-muted-foreground">
            {payload.afterLabel}
          </span>
        </div>
      </div>
    </section>
  );
});
