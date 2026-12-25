"use client";

import * as React from "react";
import { ArrowUpDown, Download, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, triggerFileDownload } from "@/lib/utils";
import type { DataTableColumn, DataTableRow, DataTableWidgetPayload } from "@/types/workspace";

interface DataTableWidgetProps {
  payload: DataTableWidgetPayload;
}

function formatCellValue(value: DataTableRow[string], col: DataTableColumn): React.ReactNode {
  if (value === undefined) return "—";
  if (col.format === "currency" && typeof value === "number") {
    return `$${value.toFixed(2)}`;
  }
  if (col.format === "percent" && typeof value === "number") {
    return `${value.toFixed(1)}%`;
  }
  if (col.format === "number" && typeof value === "number") {
    return value.toLocaleString();
  }
  if (col.format === "badge") {
    const str = String(value);
    const variant =
      str.toLowerCase().includes("optimal") || str.toLowerCase().includes("healthy")
        ? "success"
        : str.toLowerCase().includes("warn")
        ? "warning"
        : "info";
    return <Badge variant={variant}>{str}</Badge>;
  }
  return String(value);
}

export const DataTableWidget = React.memo(function DataTableWidget({ payload }: DataTableWidgetProps) {
  const [filter, setFilter] = React.useState("");
  const [sortKey, setSortKey] = React.useState<string | null>(null);
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");

  const filteredAndSortedRows = React.useMemo(() => {
    const q = filter.trim().toLowerCase();
    const filtered = q
      ? payload.rows.filter((row) =>
          Object.values(row).some((val) => String(val).toLowerCase().includes(q))
        )
      : payload.rows;

    if (!sortKey) return filtered;
    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      return sortDir === "asc"
        ? String(av ?? "").localeCompare(String(bv ?? ""))
        : String(bv ?? "").localeCompare(String(av ?? ""));
    });
  }, [filter, payload.rows, sortDir, sortKey]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const handleExportCsv = () => {
    const headers = payload.columns.map((c) => `"${c.label}"`).join(",");
    const body = filteredAndSortedRows
      .map((row) =>
        payload.columns.map((c) => `"${String(row[c.key] ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    triggerFileDownload(
      `${payload.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`,
      `${headers}\n${body}`,
      "text/csv;charset=utf-8"
    );
  };

  return (
    <section
      aria-label={payload.title}
      className="my-3 overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
        <div>
          <h4 className="text-sm font-semibold text-foreground">{payload.title}</h4>
          {payload.subtitle ? (
            <p className="text-[11px] text-muted-foreground">{payload.subtitle}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter rows..."
              aria-label="Filter table rows"
              className="h-7 w-36 rounded-md border border-input bg-background pl-7 pr-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <Button
            variant="outline"
            size="xs"
            onClick={handleExportCsv}
            aria-label="Export table as CSV"
            className="h-7 gap-1"
          >
            <Download className="h-3 w-3" />
            <span>CSV</span>
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-muted-foreground">
              {payload.columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    "px-3 py-2 font-semibold",
                    col.align === "right"
                      ? "text-right"
                      : col.align === "center"
                      ? "text-center"
                      : "text-left"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleSort(col.key)}
                    className="inline-flex items-center gap-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{col.label}</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {filteredAndSortedRows.map((row, rIdx) => (
              <tr key={rIdx} className="transition-colors hover:bg-accent/40">
                {payload.columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "px-3 py-2 font-medium text-foreground",
                      col.align === "right"
                        ? "text-right font-mono tabular-nums"
                        : col.align === "center"
                        ? "text-center"
                        : "text-left"
                    )}
                  >
                    {formatCellValue(row[col.key] ?? "", col)}
                  </td>
                ))}
              </tr>
            ))}
            {filteredAndSortedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={payload.columns.length}
                  className="px-3 py-6 text-center text-muted-foreground"
                >
                  No rows match &ldquo;{filter}&rdquo;
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {payload.summaryNote ? (
        <div className="border-t border-border bg-muted/20 px-4 py-2 text-[11px] text-muted-foreground">
          {payload.summaryNote}
        </div>
      ) : null}
    </section>
  );
});
