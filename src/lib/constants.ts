import type {
  ModelOption,
  PromptTemplate,
  SlashCommandDef,
  WorkspacePreferences,
} from "@/types/workspace";

/**
 * UI pipeline options sent as `modelId` in the `POST /api/chat` request body.
 *
 * In Mock Mode all options resolve to the deterministic streaming stub
 * (`src/app/api/chat/route.ts`).
 *
 * TODO(backend): Map each `ModelId` server-side to your real LLM provider
 * (Gemini, OpenAI, Groq, OpenRouter, vLLM, etc.) so API keys never leave the server.
 */
export const MODEL_OPTIONS: ModelOption[] = [
  {
    id: "local-rag-agent",
    label: "Mock RAG Streaming Simulator",
    provider: "Local Stub (Active)",
    contextWindow: "128K",
    description:
      "Deterministic mock SSE stream with 4 sample documents, tool traces, and Generative UI widgets.",
    badge: "Mock",
  },
  {
    id: "gemini-3.1-flash-lite",
    label: "Gemini Flash-Lite (Backend Slot)",
    provider: "Planned: Google AI",
    contextWindow: "1M",
    description:
      "Fast low-latency pipeline slot. Currently handled by the local mock stub until backend connects.",
    badge: "Slot",
  },
  {
    id: "groq-gpt-oss-20b",
    label: "GPT-OSS 20B (Backend Slot)",
    provider: "Planned: Groq LPU",
    contextWindow: "128K",
    description:
      "High-throughput inference slot. Currently handled by the local mock stub until backend connects.",
    badge: "Slot",
  },
  {
    id: "groq-gpt-oss-120b",
    label: "GPT-OSS 120B (Backend Slot)",
    provider: "Planned: Groq LPU",
    contextWindow: "128K",
    description:
      "Heavy reasoning pipeline slot. Currently handled by the local mock stub until backend connects.",
    badge: "Slot",
  },
  {
    id: "openrouter-free",
    label: "OpenRouter Auto (Backend Slot)",
    provider: "Planned: OpenRouter",
    contextWindow: "128K",
    description:
      "Multi-provider fallback router slot. Currently handled by the local mock stub until backend connects.",
    badge: "Slot",
  },
];

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  modelId: "local-rag-agent",
  systemPrompt:
    "You are NexusRAG, a helpful and accurate AI assistant. Answer general questions directly and naturally. When retrieved workspace document excerpts are provided in context, ground document-specific claims using inline [n] citations.",
  temperature: 0.3,
  maxTokens: 2048,
  theme: "dark",
  simulateNetworkDrop: false,
  topKChunks: 4,
};

export const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: "tpl-finops",
    title: "Q4 FinOps & RAG Cost Audit",
    category: "FinOps",
    description: "Analyze token economics, GPU spend, and margin trends with interactive chart & table widgets.",
    prompt:
      "/rag Analyze our Q4 2025 vs Q1 2026 RAG inference unit economics, latency SLAs, and gross margin impact. Include a financial breakdown chart and comparison table.",
  },
  {
    id: "tpl-architecture",
    title: "Hybrid Vector Retrieval Architecture",
    category: "Architecture",
    description: "Inspect HNSW + BM25 reranking pipeline and generate executable TypeScript code.",
    prompt:
      "/tool Explain our two-stage HNSW + Cross-Encoder reranking architecture and generate a TypeScript cosine-similarity reranker snippet we can run in the sandbox.",
  },
  {
    id: "tpl-security",
    title: "Zero-Trust PII Redaction & Compliance",
    category: "RAG",
    description: "Review chunk-level ACL enforcement, SOC2 controls, and embedding leakage mitigations.",
    prompt:
      "/rag Summarize the tenant isolation, PII redaction, and RBAC vector filtering guarantees from our Security Compliance Playbook.",
  },
  {
    id: "tpl-code-sim",
    title: "Python Streaming Chunk Benchmark",
    category: "Code",
    description: "Generate an interactive Python script to benchmark chunk overlap and recall@k.",
    prompt:
      "/tool Write a Python script to evaluate Recall@5 and MRR across semantic chunk sizes (256 vs 512 tokens) and show a pipeline comparison.",
  },
];

export const SLASH_COMMANDS: SlashCommandDef[] = [
  {
    command: "/rag",
    label: "Force RAG Retrieval",
    description: "Query the mock corpus first and ground every claim with inline [n] citations.",
    usage: "/rag <question about indexed documents>",
  },
  {
    command: "/tool",
    label: "Invoke Agent Tools",
    description: "Stream multi-step tool pipeline (search_database -> parse_json -> render_ui -> synthesize).",
    usage: "/tool <analysis or code generation task>",
  },
  {
    command: "/clear",
    label: "Clear Thread",
    description: "Reset the current conversation messages while preserving workspace settings.",
    usage: "/clear",
  },
];
