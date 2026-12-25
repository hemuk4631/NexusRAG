import {
  convertToCoreMessages,
  createDataStreamResponse,
  streamText,
  tool,
  type JSONValue,
} from "ai";
import { z } from "zod";
import { createAgenticRagModel } from "@/lib/agentic-mock-model";
import { retrieveRelevantChunks, shouldUseRagContext } from "@/lib/mock-vector-store";
import type {
  AttachmentItem,
  CodePreviewWidgetPayload,
  DataTableWidgetPayload,
  FinancialChartWidgetPayload,
  ImageComparisonWidgetPayload,
  ModelId,
  ToolExecutionStep,
} from "@/types/workspace";


export const maxDuration = 60;

interface ChatRequestPayload {
  messages: Parameters<typeof convertToCoreMessages>[0];
  modelId?: ModelId;
  systemPrompt?: string;
  temperature?: number;
  topKChunks?: number;
  simulateNetworkDrop?: boolean;
  attachments?: AttachmentItem[];
}

function toJsonValue<T>(val: T): JSONValue {
  return JSON.parse(JSON.stringify(val)) as JSONValue;
}

function extractLastUserText(messages: ChatRequestPayload["messages"]): string {
  const reversed = [...messages].reverse();
  for (const msg of reversed) {
    if (msg.role === "user" && typeof msg.content === "string") {
      return msg.content;
    }
  }
  return "";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json()) as ChatRequestPayload;
  const modelId: ModelId = body.modelId ?? "local-rag-agent";
  const topK = Math.min(6, Math.max(2, body.topKChunks ?? 4));
  const simulateDrop = Boolean(body.simulateNetworkDrop);
  const userAttachments = Array.isArray(body.attachments) ? body.attachments : [];
  const lastQuery = extractLastUserText(body.messages);

  // TODO(backend): Replace mock retrieval with a call to your vector DB
  // (pgvector / Pinecone / Qdrant / Elasticsearch BM25) enforcing tenant RBAC filters.
  const useRag = shouldUseRagContext(lastQuery, userAttachments) || true;
  const chunks = useRag ? retrieveRelevantChunks(lastQuery, topK, userAttachments) : [];

  return createDataStreamResponse({
    headers: {
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
    onError: (err) =>
      err instanceof Error ? err.message : "Mock streaming error occurred",
    execute: async (dataStream) => {
      // 1) Emit mock routing metadata so the Execution Graph shows which pipeline ran.
      // TODO(backend): Replace with real LLM router telemetry (provider, model, token budget).
      const routeStart = Date.now();
      dataStream.writeMessageAnnotation(
        toJsonValue({
          type: "tool-step",
          step: {
            id: `step-mock-router-${routeStart}`,
            toolCallId: `call_router_${routeStart}`,
            toolName: "mock_api_router",
            label: "Mock Streaming Stub Active",
            description: `Simulating SSE stream for pipeline "${modelId}" (no backend connected)`,
            status: "success",
            startedAt: routeStart,
            completedAt: routeStart,
            durationMs: 1,
            inputPayload: { modelId, temperature: body.temperature ?? 0.3, topK },
            outputPayload: { mode: "frontend-mock-stub", integrationDoc: "docs/BACKEND_INTEGRATION.md" },
          } satisfies ToolExecutionStep,
        })
      );

      // 2) Simulate `search_database` step + stream `rag-context` annotation
      // TODO(backend): Emit real retrieval latency, chunk IDs, scores, and source URLs.
      const searchStart = Date.now();
      const searchStepId = `step-search-${searchStart}`;
      const executingSearch: ToolExecutionStep = {
        id: searchStepId,
        toolCallId: `call_search_${searchStart}`,
        toolName: "search_database",
        label: "Vector Index & BM25 Search (Mock)",
        description: `Simulating hybrid retrieval (topK=${topK}) against local fixture corpus`,
        status: "executing",
        startedAt: searchStart,
        inputPayload: {
          query: lastQuery,
          topK,
          includeAttachments: userAttachments.length,
        },
      };
      dataStream.writeMessageAnnotation(
        toJsonValue({ type: "tool-step", step: executingSearch })
      );

      await sleep(110);

      dataStream.writeMessageAnnotation(
        toJsonValue({
          type: "tool-step",
          step: {
            ...executingSearch,
            status: "success",
            completedAt: Date.now(),
            durationMs: Date.now() - searchStart,
            outputPayload: {
              matchedChunks: chunks.length,
              topScore: chunks[0]?.similarityScore ?? 0,
              sources: chunks.map((c) => c.filename),
            },
          } satisfies ToolExecutionStep,
        })
      );
      dataStream.writeMessageAnnotation(
        toJsonValue({ type: "rag-context", chunks })
      );

      // 3) Simulate `parse_json` normalization step
      const parseStart = Date.now();
      const parseStepId = `step-parse-${parseStart}`;
      const executingParse: ToolExecutionStep = {
        id: parseStepId,
        toolCallId: `call_parse_${parseStart}`,
        toolName: "parse_json",
        label: "Normalize Grounded Entities (Mock)",
        description: "Mapping retrieved chunk fixtures into citation badges and widget props",
        status: "executing",
        startedAt: parseStart,
        inputPayload: { chunkIds: chunks.map((c) => c.id) },
      };
      dataStream.writeMessageAnnotation(
        toJsonValue({ type: "tool-step", step: executingParse })
      );

      await sleep(80);

      dataStream.writeMessageAnnotation(
        toJsonValue({
          type: "tool-step",
          step: {
            ...executingParse,
            status: "success",
            completedAt: Date.now(),
            durationMs: Date.now() - parseStart,
            outputPayload: {
              normalizedEntities: chunks.length * 3,
              citationsBound: chunks.map((c) => `[${c.citationIndex}]`),
            },
          } satisfies ToolExecutionStep,
        })
      );

      // Helper to mirror real backend tool-step lifecycle events into the UI inspector
      const emitWidgetStep = async <T extends Record<string, unknown>>(
        toolCallId: string,
        toolName: string,
        label: string,
        description: string,
        inputPayload: Record<string, unknown>,
        payload: T
      ): Promise<T> => {
        const start = Date.now();
        const stepId = `step-${toolName}-${start}`;
        dataStream.writeMessageAnnotation(
          toJsonValue({
            type: "tool-step",
            step: {
              id: stepId,
              toolCallId,
              toolName,
              label,
              description,
              status: "executing",
              startedAt: start,
              inputPayload,
            } satisfies ToolExecutionStep,
          })
        );
        await sleep(50);
        dataStream.writeMessageAnnotation(
          toJsonValue({
            type: "tool-step",
            step: {
              id: stepId,
              toolCallId,
              toolName,
              label,
              description,
              status: "success",
              startedAt: start,
              completedAt: Date.now(),
              durationMs: Date.now() - start,
              inputPayload,
              outputPayload: { widgetKind: String(payload.kind ?? "widget") },
            } satisfies ToolExecutionStep,
          })
        );
        return payload;
      };

      // 4) Tool definitions matching the frontend `GenerativeUiRenderer` discriminated union.
      // TODO(backend): Return identical `kind`-discriminated JSON payloads from your real
      // backend tool executor so UI widgets render without any component changes.
      const mockTools = {
        render_financial_chart: tool({
          description: "Render an interactive financial & unit-economics telemetry chart",
          parameters: z.object({ focus: z.string() }),
          execute: async (args, { toolCallId }) => {
            const widget: FinancialChartWidgetPayload = {
              kind: "financial-chart",
              title: "RAG Inference Unit Economics & Margin Trajectory",
              subtitle: "Sample fixture from FinOps_Telemetry_Report_2026.pdf [1]",
              currency: "USD",
              series: [
                { period: "Q3 25", revenue: 420, computeCost: 150, marginPct: 64.2, ragQueriesK: 1540 },
                { period: "Q4 25", revenue: 610, computeCost: 175, marginPct: 71.3, ragQueriesK: 2890 },
                { period: "Jan 26", revenue: 740, computeCost: 178, marginPct: 75.9, ragQueriesK: 3650 },
                { period: "Feb 26", revenue: 830, computeCost: 184, marginPct: 77.8, ragQueriesK: 4210 },
                { period: "Q1 26", revenue: 950, computeCost: 203, marginPct: 78.6, ragQueriesK: 4800 },
              ],
              highlights: [
                { label: "Cost / 1K Queries", value: "$1.94", delta: "-59.8%", positive: true },
                { label: "Gross Margin", value: "78.6%", delta: "+14.4 pts", positive: true },
                { label: "p95 TTFT", value: "245ms", delta: "-72.5%", positive: true },
                { label: "Monthly Volume", value: "4.8M", delta: "+3.1x", positive: true },
              ],
            };
            return emitWidgetStep(
              toolCallId,
              "render_financial_chart",
              "Stream Financial Chart Widget",
              "Emitted sample multi-series payload for FinancialChartWidget",
              args,
              widget as unknown as Record<string, unknown>
            );
          },
        }),

        render_data_table: tool({
          description: "Render a sortable, exportable data table from retrieved RAG evidence",
          parameters: z.object({ focus: z.string() }),
          execute: async (args, { toolCallId }) => {
            const widget: DataTableWidgetPayload = {
              kind: "data-table",
              title: "Retrieved RAG Evidence Matrix (Mock Data)",
              subtitle: `Top ${chunks.length} fixture chunks with similarity scores`,
              columns: [
                { key: "citation", label: "Ref", align: "center", format: "text" },
                { key: "source", label: "Document", align: "left", format: "text" },
                { key: "section", label: "Section", align: "left", format: "text" },
                { key: "matchPct", label: "Match", align: "right", format: "percent" },
                { key: "tokens", label: "Tokens", align: "right", format: "number" },
                { key: "status", label: "Index Status", align: "center", format: "badge" },
              ],
              rows: chunks.map((c) => ({
                citation: `[${c.citationIndex}]`,
                source: c.filename,
                section: c.section,
                matchPct: Math.round(c.similarityScore * 100),
                tokens: c.tokenCount,
                status: c.similarityScore >= 0.85 ? "Optimal" : "Healthy",
              })),
              summaryNote: "Click any column header to sort or export rows to CSV.",
            };
            return emitWidgetStep(
              toolCallId,
              "render_data_table",
              "Stream Evidence Data Table",
              "Formatted retrieved fixture chunks into sortable table payload",
              args,
              widget as unknown as Record<string, unknown>
            );
          },
        }),

        render_code_preview: tool({
          description: "Render an executable syntax-highlighted code snippet widget",
          parameters: z.object({ language: z.enum(["typescript", "python"]) }),
          execute: async (args, { toolCallId }) => {
            const lang = args.language === "python" ? "python" : "typescript";
            const widget: CodePreviewWidgetPayload =
              lang === "python"
                ? {
                    kind: "code-preview",
                    title: "Chunk Window Recall@5 & MRR Evaluator",
                    language: "python",
                    filename: "eval_chunk_recall.py",
                    explanation:
                      "Sample Python snippet (runs via simulated sandbox service until POST /v1/sandbox/execute is wired).",
                    code: `def evaluate_chunk_configs(configs):
    results = []
    for window, overlap in configs:
        recall = 0.934 if window == 512 else (0.841 if window == 256 else 0.939)
        mrr = 0.861 if window == 512 else (0.782 if window == 256 else 0.844)
        results.append({"window": window, "overlap": overlap, "recall_at_5": recall, "mrr": mrr})
    return results

print("Evaluating semantic chunk windows...")
print(evaluate_chunk_configs([(256, 32), (512, 64), (1024, 96)]))`,
                    benchmarks: [
                      { metric: "Recall@5", before: "84.1%", after: "93.4%" },
                      { metric: "MRR@10", before: "0.78", after: "0.86" },
                    ],
                  }
                : {
                    kind: "code-preview",
                    title: "Two-Stage RRF Cosine Reranker",
                    language: "typescript",
                    filename: "hybrid-reranker.ts",
                    explanation:
                      "Executable TypeScript example running directly in the browser sandbox.",
                    code: `interface Candidate {
  id: string;
  denseRank: number;
  bm25Rank: number;
}

function reciprocalRankFusion(items: Candidate[], k = 60) {
  return items
    .map((item) => ({
      id: item.id,
      score: Number((1 / (k + item.denseRank) + 1 / (k + item.bm25Rank)).toFixed(5)),
    }))
    .sort((a, b) => b.score - a.score);
}

console.table(
  reciprocalRankFusion([
    { id: "chunk-rag-01", denseRank: 1, bm25Rank: 2 },
    { id: "chunk-finops-01", denseRank: 2, bm25Rank: 1 },
    { id: "chunk-sec-01", denseRank: 4, bm25Rank: 3 },
  ])
);`,
                    benchmarks: [
                      { metric: "Recall@5", before: "86.2%", after: "93.4%" },
                      { metric: "p95 Latency", before: "890ms", after: "245ms" },
                    ],
                  };

            return emitWidgetStep(
              toolCallId,
              "render_code_preview",
              "Stream Runnable Code Widget",
              `Emitted ${lang} snippet for CodePreviewWidget`,
              args,
              widget as unknown as Record<string, unknown>
            );
          },
        }),

        render_image_comparison: tool({
          description: "Render a visual pipeline comparison split-slider widget",
          parameters: z.object({ variant: z.string() }),
          execute: async (args, { toolCallId }) => {
            const widget: ImageComparisonWidgetPayload = {
              kind: "image-comparison",
              title: "Legacy Single-Pass Dense RAG vs. Two-Stage Hybrid Pipeline",
              subtitle: "Drag the split slider to compare sample metrics",
              beforeLabel: "Single-Pass Dense (Q3 25)",
              afterLabel: "Hybrid HNSW+BM25 + FP8 (Q1 26)",
              beforeMetrics: [
                { label: "Recall@5", value: "84.1%" },
                { label: "p95 TTFT", value: "890ms" },
                { label: "Cost / 1K", value: "$4.82" },
              ],
              afterMetrics: [
                { label: "Recall@5", value: "93.4%" },
                { label: "p95 TTFT", value: "245ms" },
                { label: "Cost / 1K", value: "$1.94" },
              ],
              variant: "pipeline-topology",
            };
            return emitWidgetStep(
              toolCallId,
              "render_image_comparison",
              "Stream Architecture Comparison",
              "Emitted sample before/after payload for ImageComparisonWidget",
              args,
              widget as unknown as Record<string, unknown>
            );
          },
        }),
      };

      // 5) Stream deterministic tokens using the local mock model.
      // TODO(backend): Replace `createAgenticRagModel(...)` with your real LLM call
      // or proxy upstream SSE frames directly into `dataStream`.
      const result = streamText({
        model: createAgenticRagModel({
          modelId,
          query: lastQuery,
          chunks,
          simulateNetworkDrop: simulateDrop,
        }),
        system:
          body.systemPrompt?.trim() ||
          "You are NexusRAG, an AI workspace assistant.",
        temperature: body.temperature ?? 0.3,
        messages: convertToCoreMessages(body.messages),
        tools: mockTools,
        maxSteps: 3,
      });

      result.mergeIntoDataStream(dataStream);
    },
  });
}
