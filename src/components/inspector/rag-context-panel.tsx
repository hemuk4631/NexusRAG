"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Database, FileText, FileCode, Sparkles, BookOpen } from "lucide-react";
import { fetchCorpusCatalog } from "@/services/corpus.service";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { RagChunk } from "@/types/workspace";

interface RagContextPanelProps {
  chunks: RagChunk[];
}

function highlightPassages(content: string, passages: string[]): React.ReactNode {
  if (!passages || passages.length === 0) return content;
  const target = passages.find((p) => p && content.toLowerCase().includes(p.toLowerCase()));
  if (!target) return content;

  const lowerContent = content.toLowerCase();
  const idx = lowerContent.indexOf(target.toLowerCase());
  if (idx === -1) return content;

  const before = content.slice(0, idx);
  const match = content.slice(idx, idx + target.length);
  const after = content.slice(idx + target.length);

  return (
    <>
      {before}
      <mark className="rounded bg-amber-400/30 px-1 py-0.5 text-foreground dark:bg-amber-400/25 dark:text-amber-100">
        {match}
      </mark>
      {after}
    </>
  );
}

export function RagContextPanel({ chunks }: RagContextPanelProps) {
  const highlightedChunkId = useWorkspaceStore((s) => s.highlightedChunkId);
  const setHighlightedChunkId = useWorkspaceStore((s) => s.setHighlightedChunkId);
  const chunkRefs = React.useRef<Record<string, HTMLElement | null>>({});

  // Server state seam: TanStack Query calls `src/services/corpus.service.ts`
  // which switches cleanly from mock fixtures to `GET /v1/corpus`.
  const corpusQuery = useQuery({
    queryKey: ["corpus-catalog"],
    queryFn: () => fetchCorpusCatalog(),
  });

  React.useEffect(() => {
    if (!highlightedChunkId) return;
    const node = chunkRefs.current[highlightedChunkId];
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightedChunkId]);

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      {/* Retrieved Chunks */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>Retrieved Vector Chunks ({chunks.length})</span>
          </div>
          {chunks.length > 0 ? (
            <Badge variant="info" className="font-mono">
              Top {chunks.length} Reranked
            </Badge>
          ) : null}
        </div>

        {chunks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-center text-xs text-muted-foreground">
            Send a prompt or use <code className="font-mono text-foreground">/rag</code> to
            visualize retrieved document chunks, similarity scores, and highlighted passages.
          </div>
        ) : (
          <div className="space-y-2.5">
            {chunks.map((chunk) => {
              const pct = Math.round(chunk.similarityScore * 100);
              const isHighlighted = highlightedChunkId === chunk.id;
              return (
                <article
                  key={chunk.id}
                  ref={(el) => {
                    chunkRefs.current[chunk.id] = el;
                  }}
                  onClick={() => setHighlightedChunkId(chunk.id)}
                  className={cn(
                    "cursor-pointer rounded-xl border bg-card p-3 transition-all",
                    isHighlighted
                      ? "border-primary ring-2 ring-primary/40 shadow-md"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex h-5 min-w-[1.35rem] shrink-0 items-center justify-center rounded bg-primary font-mono text-[11px] font-bold text-primary-foreground">
                        {chunk.citationIndex}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {chunk.fileType === "pdf" ? (
                            <FileText className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                          ) : (
                            <FileCode className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                          )}
                          <span className="truncate text-xs font-semibold text-foreground">
                            {chunk.filename}
                          </span>
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground">
                          p.{chunk.pageNumber} • {chunk.section}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant={pct >= 85 ? "success" : pct >= 72 ? "info" : "warning"}
                      className="shrink-0 font-mono"
                    >
                      {pct}% match
                    </Badge>
                  </div>

                  {/* Similarity Meter */}
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      style={{ width: `${pct}%` }}
                      className={cn(
                        "h-full rounded-full transition-all",
                        pct >= 85 ? "bg-emerald-500" : pct >= 72 ? "bg-sky-500" : "bg-amber-500"
                      )}
                    />
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-foreground/90">
                    {highlightPassages(chunk.content, chunk.highlightedPassages)}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                    <span>{chunk.id}</span>
                    <span>{chunk.tokenCount} tokens</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Indexed Knowledge Corpus (TanStack Query Server State) */}
      <div className="border-t border-border pt-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Database className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Indexed Corpus (Mock API)</span>
          </div>
          {corpusQuery.data ? (
            <span className="font-mono text-[10px] text-muted-foreground">
              {corpusQuery.data.embeddingDimensions}d
            </span>
          ) : null}
        </div>

        {corpusQuery.isLoading ? (
          <div className="space-y-2">
            <div className="h-12 animate-pulse rounded-lg bg-muted/60" />
            <div className="h-12 animate-pulse rounded-lg bg-muted/60" />
          </div>
        ) : corpusQuery.data ? (
          <div className="space-y-1.5">
            {corpusQuery.data.documents.map((doc) => (
              <div
                key={doc.id}
                className="rounded-lg border border-border/80 bg-muted/25 px-2.5 py-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="truncate font-medium text-foreground">{doc.filename}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    {doc.pageCount}p
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                  {doc.summary}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
