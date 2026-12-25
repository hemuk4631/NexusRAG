"use client";

import * as React from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  AlertCircle,
  Loader2,
  Workflow,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn, formatDuration } from "@/lib/utils";
import type { ToolExecutionStatus, ToolExecutionStep } from "@/types/workspace";

interface AgentExecutionGraphProps {
  steps: ToolExecutionStep[];
}

function StatusBadge({ status }: { status: ToolExecutionStatus }) {
  switch (status) {
    case "pending":
      return (
        <Badge variant="secondary">
          <Clock className="h-3 w-3" />
          Pending
        </Badge>
      );
    case "executing":
      return (
        <Badge variant="info">
          <Loader2 className="h-3 w-3 animate-spin" />
          Executing
        </Badge>
      );
    case "success":
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          Success
        </Badge>
      );
    case "error":
      return (
        <Badge variant="destructive">
          <AlertCircle className="h-3 w-3" />
          Error
        </Badge>
      );
  }
}

export function AgentExecutionGraph({ steps }: AgentExecutionGraphProps) {
  const [expandedIds, setExpandedIds] = React.useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (steps.length === 0) {
    return (
      <div className="p-3">
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-center text-xs text-muted-foreground">
          <Workflow className="mx-auto mb-2 h-6 w-6 text-muted-foreground/70" />
          Tool calls (<code className="font-mono text-foreground">search_database</code> →{" "}
          <code className="font-mono text-foreground">parse_json</code> →{" "}
          <code className="font-mono text-foreground">synthesize_answer</code>) will stream here in
          real time.
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-3">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <Workflow className="h-3.5 w-3.5 text-primary" />
          <span>Execution Pipeline ({steps.length} steps)</span>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground">
          {formatDuration(
            steps.reduce((acc, s) => acc + (s.durationMs ?? 0), 0)
          )}{" "}
          total
        </span>
      </div>

      <ol className="relative ml-2.5 space-y-3 border-l border-border pl-4">
        {steps.map((step) => {
          const expanded = Boolean(expandedIds[step.id]);
          return (
            <li key={step.id} className="relative">
              {/* Timeline Node Dot */}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -left-[21px] top-3 h-2.5 w-2.5 rounded-full border-2 border-background",
                  step.status === "success"
                    ? "bg-emerald-500"
                    : step.status === "executing"
                    ? "animate-pulse bg-sky-500"
                    : step.status === "error"
                    ? "bg-destructive"
                    : "bg-muted-foreground"
                )}
              />

              <div className="rounded-xl border border-border bg-card p-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                        {step.toolName}
                      </code>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {formatDuration(step.durationMs)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-foreground">{step.label}</p>
                    <p className="text-[11px] text-muted-foreground">{step.description}</p>
                  </div>

                  <StatusBadge status={step.status} />
                </div>

                {step.errorMessage ? (
                  <div className="mt-2 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-[11px] text-destructive dark:text-red-300">
                    {step.errorMessage}
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={() => toggleExpand(step.id)}
                  aria-expanded={expanded}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {expanded ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                  <span>{expanded ? "Hide JSON Payloads" : "Inspect JSON Payloads"}</span>
                </button>

                {expanded ? (
                  <div className="mt-2 space-y-2 border-t border-border/70 pt-2 font-mono text-[10px]">
                    <div>
                      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Input Arguments
                      </div>
                      <pre className="max-h-36 overflow-auto rounded-md bg-muted/60 p-2 text-foreground">
                        {JSON.stringify(step.inputPayload, null, 2)}
                      </pre>
                    </div>
                    {step.outputPayload ? (
                      <div>
                        <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Output Result
                        </div>
                        <pre className="max-h-40 overflow-auto rounded-md bg-muted/60 p-2 text-emerald-700 dark:text-emerald-300">
                          {JSON.stringify(step.outputPayload, null, 2)}
                        </pre>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
