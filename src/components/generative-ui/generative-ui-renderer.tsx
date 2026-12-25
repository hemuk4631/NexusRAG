"use client";

import * as React from "react";
import type { ToolInvocation } from "@ai-sdk/ui-utils";
import { Loader2 } from "lucide-react";
import { DataTableWidget } from "@/components/generative-ui/data-table-widget";
import { FinancialChartWidget } from "@/components/generative-ui/financial-chart-widget";
import { CodePreviewWidget } from "@/components/generative-ui/code-preview-widget";
import { ImageComparisonWidget } from "@/components/generative-ui/image-comparison-widget";
import type { GenerativeUiPayload } from "@/types/workspace";

interface GenerativeUiRendererProps {
  toolInvocation: ToolInvocation;
}

function isGenerativeUiPayload(val: unknown): val is GenerativeUiPayload {
  if (typeof val !== "object" || val === null) return false;
  const candidate = val as { kind?: unknown };
  return (
    candidate.kind === "data-table" ||
    candidate.kind === "financial-chart" ||
    candidate.kind === "code-preview" ||
    candidate.kind === "image-comparison"
  );
}

export const GenerativeUiRenderer = React.memo(function GenerativeUiRenderer({
  toolInvocation,
}: GenerativeUiRendererProps) {
  if (toolInvocation.state !== "result") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="my-2 flex items-center gap-2.5 rounded-xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3 text-xs text-muted-foreground"
      >
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>
          Streaming Generative UI widget via <code className="font-mono text-foreground">{toolInvocation.toolName}</code>…
        </span>
      </div>
    );
  }

  const result: unknown = toolInvocation.result;
  if (!isGenerativeUiPayload(result)) {
    return null;
  }

  switch (result.kind) {
    case "financial-chart":
      return <FinancialChartWidget payload={result} />;
    case "data-table":
      return <DataTableWidget payload={result} />;
    case "code-preview":
      return <CodePreviewWidget payload={result} />;
    case "image-comparison":
      return <ImageComparisonWidget payload={result} />;
    default:
      return null;
  }
});
