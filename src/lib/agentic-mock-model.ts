/**
 * MOCK STREAMING GENERATOR (Frontend Development & Showcase Fixture)
 *
 * Implements the Vercel AI SDK `LanguageModelV1` contract locally to emit
 * realistic token-by-token SSE chunks, tool invocations, and optional mid-stream
 * network drops — without calling any external LLM provider or requiring API keys.
 *
 * TODO(backend): Remove or bypass this module once `POST /api/chat` (or
 * `NEXT_PUBLIC_CHAT_STREAM_URL`) connects to a real backend LLM/agent service.
 * See `docs/BACKEND_INTEGRATION.md` for the expected streaming wire format.
 */

import type {
  LanguageModelV1,
  LanguageModelV1CallOptions,
  LanguageModelV1StreamPart,
} from "@ai-sdk/provider";
import { simulateReadableStream } from "ai";
import type { ModelId, RagChunk } from "@/types/workspace";

interface AgenticPlan {
  toolCalls: Array<{
    toolCallId: string;
    toolName:
      | "render_financial_chart"
      | "render_data_table"
      | "render_code_preview"
      | "render_image_comparison";
    args: Record<string, unknown>;
  }>;
  answerMarkdown: string;
}

function buildGroundedPlan(
  query: string,
  chunks: RagChunk[],
  modelId: ModelId
): AgenticPlan {
  const lower = query.toLowerCase();
  const c1 = chunks[0];
  const c2 = chunks[1] ?? chunks[0];
  const c3 = chunks[2] ?? chunks[0];

  const toolCalls: AgenticPlan["toolCalls"] = [];

  const wantsFinOps =
    lower.includes("finops") ||
    lower.includes("cost") ||
    lower.includes("margin") ||
    lower.includes("revenue") ||
    lower.includes("chart") ||
    lower.includes("q4") ||
    lower.includes("q1");

  const wantsCode =
    lower.includes("code") ||
    lower.includes("typescript") ||
    lower.includes("python") ||
    lower.includes("script") ||
    lower.includes("rerank") ||
    lower.includes("benchmark") ||
    lower.includes("/tool");

  const wantsTable =
    lower.includes("table") ||
    lower.includes("compare") ||
    lower.includes("comparison") ||
    lower.includes("matrix") ||
    lower.includes("sla") ||
    wantsFinOps;

  const wantsComparison =
    lower.includes("compare") ||
    lower.includes("comparison") ||
    lower.includes("topology") ||
    lower.includes("before") ||
    lower.includes("pipeline");

  if (wantsFinOps) {
    toolCalls.push({
      toolCallId: `call_chart_${Date.now()}`,
      toolName: "render_financial_chart",
      args: { focus: "unit-economics", query },
    });
  }

  if (wantsTable) {
    toolCalls.push({
      toolCallId: `call_table_${Date.now() + 1}`,
      toolName: "render_data_table",
      args: { focus: "rag-benchmarks", query },
    });
  }

  if (wantsCode) {
    const language = lower.includes("python") ? "python" : "typescript";
    toolCalls.push({
      toolCallId: `call_code_${Date.now() + 2}`,
      toolName: "render_code_preview",
      args: { language, query },
    });
  }

  if (wantsComparison) {
    toolCalls.push({
      toolCallId: `call_cmp_${Date.now() + 3}`,
      toolName: "render_image_comparison",
      args: { variant: "pipeline-topology" },
    });
  }

  // Default rich table widget on generic RAG queries when no specific widget matched
  if (toolCalls.length === 0) {
    toolCalls.push({
      toolCallId: `call_table_${Date.now() + 4}`,
      toolName: "render_data_table",
      args: { focus: "retrieval-summary", query },
    });
  }

  const lines: string[] = [
    `Synthesizing via **${modelId}** across **${chunks.length} reranked vector chunks** from the knowledge store:`,
    "",
  ];

  if (c1) {
    lines.push(
      `### Primary Evidence — ${c1.filename} [1]`,
      `${c1.content} [1]`,
      ""
    );
  }
  if (c2 && c2.id !== c1?.id) {
    lines.push(
      `### Supporting Context — ${c2.filename} [2]`,
      `${c2.content} [2]`,
      ""
    );
  }
  if (c3 && c3.id !== c1?.id && c3.id !== c2?.id) {
    lines.push(
      `### Operational Telemetry — ${c3.filename} [3]`,
      `${c3.content} [3]`,
      ""
    );
  }

  lines.push(
    "### Recommended Next Actions",
    `- Click any inline citation badge like [1]${c2 ? " or [2]" : ""} to highlight and scroll directly to the matching chunk in the **RAG Context** inspector.`,
    "- Open the **Execution** tab on the right to inspect each deterministic tool call payload and latency.",
    "- Run any generated TypeScript/JavaScript or Python code block inline using the **Run** sandbox button."
  );

  return {
    toolCalls,
    answerMarkdown: lines.join("\n"),
  };
}

function splitIntoStreamChunks(text: string): string[] {
  // Split into 2-4 word tokens for smooth, realistic 60fps SSE streaming
  const words = text.split(/(\s+)/);
  const chunks: string[] = [];
  let buffer = "";
  for (const w of words) {
    buffer += w;
    if (buffer.length >= 12) {
      chunks.push(buffer);
      buffer = "";
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

export function createAgenticRagModel(params: {
  modelId: ModelId;
  query: string;
  chunks: RagChunk[];
  simulateNetworkDrop: boolean;
}): LanguageModelV1 {
  const plan = buildGroundedPlan(params.query, params.chunks, params.modelId);
  let stepCounter = 0;

  return {
    specificationVersion: "v1",
    provider: "nexus-rag-mock",
    modelId: params.modelId,
    defaultObjectGenerationMode: "json",

    async doGenerate(options: LanguageModelV1CallOptions) {
      return {
        text: plan.answerMarkdown,
        finishReason: "stop",
        usage: { promptTokens: 420, completionTokens: 280 },
        rawCall: { rawPrompt: options.prompt, rawSettings: {} },
      };
    },

    async doStream(options: LanguageModelV1CallOptions) {
      stepCounter += 1;
      const hasToolDefinitions = options.mode.type === "regular" && (options.mode.tools?.length ?? 0) > 0;

      // Step 1: emit tool calls if tools are provided and this is the first model turn
      if (stepCounter === 1 && hasToolDefinitions && plan.toolCalls.length > 0) {
        const parts: LanguageModelV1StreamPart[] = [
          ...plan.toolCalls.map((tc) => ({
            type: "tool-call" as const,
            toolCallType: "function" as const,
            toolCallId: tc.toolCallId,
            toolName: tc.toolName,
            args: JSON.stringify(tc.args),
          })),
          {
            type: "finish" as const,
            finishReason: "tool-calls" as const,
            usage: { promptTokens: 320, completionTokens: 64 },
          },
        ];

        return {
          stream: simulateReadableStream<LanguageModelV1StreamPart>({
            chunks: parts,
            initialDelayInMs: 40,
            chunkDelayInMs: 70,
          }),
          rawCall: { rawPrompt: options.prompt, rawSettings: {} },
        };
      }

      // Step 2: stream the grounded text response token-by-token
      const textChunks = splitIntoStreamChunks(plan.answerMarkdown);
      const dropAfterIdx = params.simulateNetworkDrop
        ? Math.max(3, Math.floor(textChunks.length * 0.35))
        : -1;

      const stream = new ReadableStream<LanguageModelV1StreamPart>({
        async start(controller) {
          for (let i = 0; i < textChunks.length; i += 1) {
            if (options.abortSignal?.aborted) {
              controller.close();
              return;
            }
            if (dropAfterIdx !== -1 && i === dropAfterIdx) {
              controller.error(
                new Error("Simulated mid-stream SSE connection drop (503 Service Unavailable)")
              );
              return;
            }
            const chunk = textChunks[i];
            if (chunk !== undefined) {
              controller.enqueue({ type: "text-delta", textDelta: chunk });
            }
            await new Promise((resolve) => setTimeout(resolve, 18));
          }

          controller.enqueue({
            type: "finish",
            finishReason: "stop",
            usage: {
              promptTokens: 480,
              completionTokens: Math.ceil(plan.answerMarkdown.length / 4),
            },
          });
          controller.close();
        },
      });

      return {
        stream,
        rawCall: { rawPrompt: options.prompt, rawSettings: {} },
      };
    },
  };
}
