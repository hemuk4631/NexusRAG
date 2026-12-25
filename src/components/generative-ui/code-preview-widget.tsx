"use client";

import * as React from "react";
import { FileCode2 } from "lucide-react";
import { CodeBlock } from "@/components/chat/code-block";
import { Badge } from "@/components/ui/badge";
import type { CodePreviewWidgetPayload } from "@/types/workspace";

interface CodePreviewWidgetProps {
  payload: CodePreviewWidgetPayload;
}

export const CodePreviewWidget = React.memo(function CodePreviewWidget({
  payload,
}: CodePreviewWidgetProps) {
  return (
    <section
      aria-label={payload.title}
      className="my-3 overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <FileCode2 className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-foreground">{payload.title}</h4>
            <p className="text-[11px] text-muted-foreground">{payload.explanation}</p>
          </div>
        </div>
        {payload.benchmarks && payload.benchmarks.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {payload.benchmarks.map((b) => (
              <Badge key={b.metric} variant="success" className="font-mono">
                {b.metric}: {b.before} → {b.after}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>

      <div className="px-3 pb-1">
        <CodeBlock
          code={payload.code}
          language={payload.language}
          filename={payload.filename}
          className="my-2"
        />
      </div>
    </section>
  );
});
