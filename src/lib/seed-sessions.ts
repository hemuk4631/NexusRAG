import type {
  CodePreviewWidgetPayload,
  DataTableWidgetPayload,
  FinancialChartWidgetPayload,
  RagChunk,
  ToolExecutionStep,
  WorkspaceSession,
} from "@/types/workspace";

const now = Date.now();
const hour = 3_600_000;
const day = 86_400_000;

const SEED_FINOPS_CHART: FinancialChartWidgetPayload = {
  kind: "financial-chart",
  title: "RAG Inference Unit Economics & Gross Margin (Q3 2025 – Q1 2026)",
  subtitle: "Monthly telemetry across semantic-cached vLLM FP8 clusters",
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

const SEED_BENCHMARK_TABLE: DataTableWidgetPayload = {
  kind: "data-table",
  title: "Retrieval & Inference Cluster Benchmark Matrix",
  subtitle: "Production telemetry from FinOps_Telemetry_Report_2026.pdf & Agentic_RAG_System_Design.md",
  columns: [
    { key: "stage", label: "Pipeline Stage", align: "left", format: "text" },
    { key: "strategy", label: "Configuration", align: "left", format: "text" },
    { key: "recall", label: "Recall@5", align: "right", format: "percent" },
    { key: "latencyMs", label: "p95 Latency (ms)", align: "right", format: "number" },
    { key: "costPer1k", label: "Cost / 1K", align: "right", format: "currency" },
    { key: "slaStatus", label: "SLA", align: "center", format: "badge" },
  ],
  rows: [
    {
      stage: "Dense Vector",
      strategy: "HNSW (M=32, ef=128)",
      recall: 86.2,
      latencyMs: 38,
      costPer1k: 0.42,
      slaStatus: "Optimal",
    },
    {
      stage: "Hybrid RRF",
      strategy: "HNSW + BM25 (k=60)",
      recall: 91.0,
      latencyMs: 54,
      costPer1k: 0.58,
      slaStatus: "Optimal",
    },
    {
      stage: "Cross-Encoder",
      strategy: "BGE Rerank Top-4",
      recall: 93.4,
      latencyMs: 112,
      costPer1k: 0.74,
      slaStatus: "Healthy",
    },
    {
      stage: "FP8 vLLM Gen",
      strategy: "Semantic Cache (0.94)",
      recall: 93.4,
      latencyMs: 245,
      costPer1k: 1.94,
      slaStatus: "Healthy",
    },
  ],
  summaryNote: "All stages pass the 300ms p95 TTFT target with 78.6% blended gross margin.",
};

const SEED_CODE_SNIPPET: CodePreviewWidgetPayload = {
  kind: "code-preview",
  title: "Reciprocal Rank Fusion (RRF) & Cosine Reranker",
  language: "typescript",
  filename: "hybrid-rrf-reranker.ts",
  explanation:
    "Deterministic TypeScript implementation combining HNSW dense rank and BM25 sparse rank using RRF (k=60), executable directly in the browser sandbox.",
  code: `interface RankedDoc {
  id: string;
  denseRank: number;
  bm25Rank: number;
  title: string;
}

function computeRrfScores(docs: RankedDoc[], k = 60) {
  return docs
    .map((doc) => {
      const rrf = 1 / (k + doc.denseRank) + 1 / (k + doc.bm25Rank);
      return { id: doc.id, title: doc.title, rrfScore: Number(rrf.toFixed(5)) };
    })
    .sort((a, b) => b.rrfScore - a.rrfScore);
}

const candidates: RankedDoc[] = [
  { id: "chunk-finops-01", denseRank: 1, bm25Rank: 2, title: "FinOps Unit Economics" },
  { id: "chunk-rag-01", denseRank: 3, bm25Rank: 1, title: "Two-Stage Hybrid Retrieval" },
  { id: "chunk-cloud-01", denseRank: 2, bm25Rank: 5, title: "SSE Backpressure & Retry" },
];

console.log("RRF Ranked Results:");
console.table(computeRrfScores(candidates));`,
  benchmarks: [
    { metric: "Recall@5", before: "84.1%", after: "93.4%" },
    { metric: "p95 TTFT", before: "890ms", after: "245ms" },
  ],
};

const SEED_RAG_CHUNKS: RagChunk[] = [
  {
    id: "chunk-finops-01",
    citationIndex: 1,
    documentId: "doc-finops-2026",
    documentTitle: "FinOps Telemetry & RAG Unit Economics Report",
    filename: "FinOps_Telemetry_Report_2026.pdf",
    fileType: "pdf",
    section: "Section 2.1 — Inference Unit Economics & Margin Expansion",
    pageNumber: 6,
    similarityScore: 0.94,
    tokenCount: 142,
    content:
      "Deploying semantic query caching (cosine threshold 0.94) alongside FP8 quantized vLLM serving reduced blended inference cost per 1K RAG requests from $4.82 in Q3 2025 to $1.94 in Q1 2026. Enterprise gross margin expanded from 64.2% to 78.6%, while monthly RAG query volume scaled 3.1x to 4.8M queries.",
    highlightedPassages: [
      "blended inference cost per 1K RAG requests from $4.82 in Q3 2025 to $1.94 in Q1 2026",
      "Enterprise gross margin expanded from 64.2% to 78.6%",
    ],
  },
  {
    id: "chunk-rag-01",
    citationIndex: 2,
    documentId: "doc-rag-design",
    documentTitle: "Agentic RAG System Design & Hybrid Retrieval Spec",
    filename: "Agentic_RAG_System_Design.md",
    fileType: "markdown",
    section: "2. Two-Stage Hybrid Retrieval (HNSW + BM25 + Rerank)",
    pageNumber: 4,
    similarityScore: 0.89,
    tokenCount: 156,
    content:
      "Single-pass dense retrieval misses exact identifier matches (SKU codes, error flags, API keys). Our pipeline executes parallel HNSW dense search (top-40, M=32, efSearch=128) and BM25 sparse retrieval (top-40), merges candidates via Reciprocal Rank Fusion (k=60), and applies a BGE cross-encoder reranker to select the final top-4 chunks.",
    highlightedPassages: [
      "parallel HNSW dense search (top-40, M=32, efSearch=128) and BM25 sparse retrieval",
      "Reciprocal Rank Fusion (k=60), and applies a BGE cross-encoder reranker",
    ],
  },
  {
    id: "chunk-finops-02",
    citationIndex: 3,
    documentId: "doc-finops-2026",
    documentTitle: "FinOps Telemetry & RAG Unit Economics Report",
    filename: "FinOps_Telemetry_Report_2026.pdf",
    fileType: "pdf",
    section: "Section 3.4 — Latency SLA & Streaming Throughput",
    pageNumber: 12,
    similarityScore: 0.86,
    tokenCount: 128,
    content:
      "Time-to-First-Token (TTFT) dropped from 890ms to 245ms at p95 after moving vector pre-filtering into the edge gateway. Streaming output throughput stabilized at 94 tokens/sec under 2,500 concurrent SSE connections with zero dropped chunks.",
    highlightedPassages: [
      "Time-to-First-Token (TTFT) dropped from 890ms to 245ms at p95",
      "Streaming output throughput stabilized at 94 tokens/sec",
    ],
  },
];

const SEED_TOOL_STEPS: ToolExecutionStep[] = [
  {
    id: "step-seed-1",
    toolCallId: "call_seed_search",
    toolName: "search_database",
    label: "Vector Index & BM25 Search",
    description: "Queried HNSW + BM25 hybrid index with topK=4 and tenant ACL filter",
    status: "success",
    startedAt: now - 3 * hour - 1400,
    completedAt: now - 3 * hour - 1290,
    durationMs: 110,
    inputPayload: {
      query: "Q1 2026 RAG unit economics gross margin and hybrid retrieval latency",
      topK: 4,
      fusion: "reciprocal_rank_k60",
    },
    outputPayload: {
      matchedChunks: 3,
      topSimilarity: 0.94,
      sources: ["FinOps_Telemetry_Report_2026.pdf", "Agentic_RAG_System_Design.md"],
    },
  },
  {
    id: "step-seed-2",
    toolCallId: "call_seed_parse",
    toolName: "parse_json",
    label: "Extract Telemetry Time-Series",
    description: "Normalized quarterly cost, margin, and p95 latency metrics into structured schema",
    status: "success",
    startedAt: now - 3 * hour - 1280,
    completedAt: now - 3 * hour - 1190,
    durationMs: 90,
    inputPayload: {
      schema: "FinOpsTelemetrySeriesV2",
      chunkIds: ["chunk-finops-01", "chunk-finops-02"],
    },
    outputPayload: {
      periodsParsed: 5,
      marginDeltaPts: 14.4,
      costReductionPct: 59.8,
    },
  },
  {
    id: "step-seed-3",
    toolCallId: "call_seed_ui_chart",
    toolName: "render_financial_chart",
    label: "Render FinOps Chart Widget",
    description: "Streamed interactive SVG financial chart component",
    status: "success",
    startedAt: now - 3 * hour - 1180,
    completedAt: now - 3 * hour - 1090,
    durationMs: 90,
    inputPayload: { widget: "financial-chart", seriesCount: 5 },
    outputPayload: SEED_FINOPS_CHART as unknown as Record<string, unknown>,
  },
  {
    id: "step-seed-4",
    toolCallId: "call_seed_ui_table",
    toolName: "render_data_table",
    label: "Render Benchmark Table",
    description: "Streamed sortable pipeline comparison table",
    status: "success",
    startedAt: now - 3 * hour - 1080,
    completedAt: now - 3 * hour - 1005,
    durationMs: 75,
    inputPayload: { widget: "data-table", rowCount: 4 },
    outputPayload: SEED_BENCHMARK_TABLE as unknown as Record<string, unknown>,
  },
  {
    id: "step-seed-5",
    toolCallId: "call_seed_ui_code",
    toolName: "render_code_preview",
    label: "Synthesize Executable RRF Snippet",
    description: "Emitted runnable TypeScript Reciprocal Rank Fusion snippet",
    status: "success",
    startedAt: now - 3 * hour - 1000,
    completedAt: now - 3 * hour - 920,
    durationMs: 80,
    inputPayload: { language: "typescript", executable: true },
    outputPayload: SEED_CODE_SNIPPET as unknown as Record<string, unknown>,
  },
];

const assistantSeedId = "msg-seed-assistant-1";

export function createSeedSessions(): WorkspaceSession[] {
  return [
    {
      id: "session-finops-flagship",
      title: "Q1 2026 RAG Unit Economics & RRF Audit",
      modelId: "local-rag-agent",
      createdAt: now - 4 * hour,
      updatedAt: now - 3 * hour,
      messages: [
        {
          id: "msg-seed-user-1",
          role: "user",
          content:
            "/rag Analyze our Q1 2026 RAG inference unit economics, gross margin expansion, and two-stage retrieval latency. Include a chart, benchmark table, and runnable RRF TypeScript code.",
          parts: [
            {
              type: "text",
              text: "/rag Analyze our Q1 2026 RAG inference unit economics, gross margin expansion, and two-stage retrieval latency. Include a chart, benchmark table, and runnable RRF TypeScript code.",
            },
          ],
          createdAt: new Date(now - 3 * hour - 1500),
        },
        {
          id: assistantSeedId,
          role: "assistant",
          content:
            "Based on the retrieved telemetry from **FinOps_Telemetry_Report_2026.pdf** [1] and **Agentic_RAG_System_Design.md** [2], our production RAG cluster achieved a step-change in both cost efficiency and tail latency between Q3 2025 and Q1 2026.\n\n### Key Findings\n- **59.8% Lower Inference Cost:** Combining semantic query caching (cosine threshold `0.94`) with FP8-quantized vLLM serving cut blended cost per 1K RAG queries from **$4.82 to $1.94**, expanding gross margin from **64.2% to 78.6%** while scaling monthly volume 3.1x to 4.8M queries [1].\n- **Two-Stage Hybrid Retrieval:** Parallel HNSW dense search (`top-40`) + BM25 sparse search fused via Reciprocal Rank Fusion (`k=60`) and reranked with BGE raised Recall@5 to **93.4%** [2].\n- **Sub-250ms Tail Latency:** Moving RBAC vector pre-filtering into the edge gateway reduced p95 Time-to-First-Token from **890ms to 245ms** at **94 tokens/sec** across 2,500 concurrent SSE streams [3].",
          parts: [
            {
              type: "tool-invocation",
              toolInvocation: {
                state: "result",
                toolCallId: "call_seed_ui_chart",
                toolName: "render_financial_chart",
                args: { widget: "financial-chart" },
                result: SEED_FINOPS_CHART,
              },
            },
            {
              type: "tool-invocation",
              toolInvocation: {
                state: "result",
                toolCallId: "call_seed_ui_table",
                toolName: "render_data_table",
                args: { widget: "data-table" },
                result: SEED_BENCHMARK_TABLE,
              },
            },
            {
              type: "tool-invocation",
              toolInvocation: {
                state: "result",
                toolCallId: "call_seed_ui_code",
                toolName: "render_code_preview",
                args: { widget: "code-preview" },
                result: SEED_CODE_SNIPPET,
              },
            },
            {
              type: "text",
              text: "Based on the retrieved telemetry from **FinOps_Telemetry_Report_2026.pdf** [1] and **Agentic_RAG_System_Design.md** [2], our production RAG cluster achieved a step-change in both cost efficiency and tail latency between Q3 2025 and Q1 2026.\n\n### Key Findings\n- **59.8% Lower Inference Cost:** Combining semantic query caching (cosine threshold `0.94`) with FP8-quantized vLLM serving cut blended cost per 1K RAG queries from **$4.82 to $1.94**, expanding gross margin from **64.2% to 78.6%** while scaling monthly volume 3.1x to 4.8M queries [1].\n- **Two-Stage Hybrid Retrieval:** Parallel HNSW dense search (`top-40`) + BM25 sparse search fused via Reciprocal Rank Fusion (`k=60`) and reranked with BGE raised Recall@5 to **93.4%** [2].\n- **Sub-250ms Tail Latency:** Moving RBAC vector pre-filtering into the edge gateway reduced p95 Time-to-First-Token from **890ms to 245ms** at **94 tokens/sec** across 2,500 concurrent SSE streams [3].",
            },
          ],
          createdAt: new Date(now - 3 * hour),
        },
      ],
      ragChunksByMessageId: {
        [assistantSeedId]: SEED_RAG_CHUNKS,
      },
      toolStepsByMessageId: {
        [assistantSeedId]: SEED_TOOL_STEPS,
      },
      attachmentsByMessageId: {},
    },
    {
      id: "session-security-yesterday",
      title: "Zero-Trust Vector RBAC & PII Scrubbing",
      modelId: "gemini-3.1-flash-lite",
      createdAt: now - day - 2 * hour,
      updatedAt: now - day - 1 * hour,
      messages: [
        {
          id: "msg-sec-u1",
          role: "user",
          content: "How are tenant isolation and PII redaction enforced before vector retrieval?",
          parts: [
            {
              type: "text",
              text: "How are tenant isolation and PII redaction enforced before vector retrieval?",
            },
          ],
          createdAt: new Date(now - day - 2 * hour),
        },
        {
          id: "msg-sec-a1",
          role: "assistant",
          content:
            "Per **Security_Compliance_Playbook.md** [1][2], tenant isolation is enforced via **push-down authorization predicates** inside the HNSW index scan (`tenant_id = $1 AND clearance_level <= $2`), paired with customer-managed KMS encryption [1]. Before chunking, a deterministic NER + regex scrubber masks SSNs, payment tokens, and API secrets while writing SHA-256 query hashes to the SOC2 Type II ledger [2].",
          parts: [
            {
              type: "text",
              text: "Per **Security_Compliance_Playbook.md** [1][2], tenant isolation is enforced via **push-down authorization predicates** inside the HNSW index scan (`tenant_id = $1 AND clearance_level <= $2`), paired with customer-managed KMS encryption [1]. Before chunking, a deterministic NER + regex scrubber masks SSNs, payment tokens, and API secrets while writing SHA-256 query hashes to the SOC2 Type II ledger [2].",
            },
          ],
          createdAt: new Date(now - day - 1 * hour),
        },
      ],
      ragChunksByMessageId: {
        "msg-sec-a1": [
          {
            id: "chunk-sec-01",
            citationIndex: 1,
            documentId: "doc-security-playbook",
            documentTitle: "Zero-Trust Vector Security & Compliance Playbook",
            filename: "Security_Compliance_Playbook.md",
            fileType: "markdown",
            section: "1. Pre-Retrieval Tenant Isolation & RBAC Filtering",
            pageNumber: 3,
            similarityScore: 0.95,
            tokenCount: 145,
            content:
              "Authorization predicates are pushed down into the HNSW index scan before similarity scoring (`tenant_id = $1 AND clearance_level <= $2`), preventing cross-tenant metadata leakage and eliminating post-filter empty result sets. Every vector partition is encrypted with customer-managed KMS keys.",
            highlightedPassages: [
              "Authorization predicates are pushed down into the HNSW index scan before similarity scoring",
            ],
          },
          {
            id: "chunk-sec-02",
            citationIndex: 2,
            documentId: "doc-security-playbook",
            documentTitle: "Zero-Trust Vector Security & Compliance Playbook",
            filename: "Security_Compliance_Playbook.md",
            fileType: "markdown",
            section: "2. Streaming PII Redaction & SOC2 Audit Trail",
            pageNumber: 9,
            similarityScore: 0.91,
            tokenCount: 130,
            content:
              "Before documents enter the chunker, a deterministic NER + regex scrubber masks SSNs, payment tokens, and API secrets with reversible vault tokens. Every retrieval event logs the SHA-256 query hash, matched chunk IDs, and actor role into an immutable SOC2 Type II audit ledger.",
            highlightedPassages: [
              "deterministic NER + regex scrubber masks SSNs, payment tokens, and API secrets",
            ],
          },
        ],
      },
      toolStepsByMessageId: {},
      attachmentsByMessageId: {},
    },
    {
      id: "session-sse-week",
      title: "SSE Backpressure & Multi-Region Failover",
      modelId: "groq-gpt-oss-20b",
      createdAt: now - 4 * day,
      updatedAt: now - 4 * day + hour,
      messages: [
        {
          id: "msg-sse-u1",
          role: "user",
          content: "Summarize the SSE reconnection strategy and circuit-breaker thresholds.",
          parts: [
            {
              type: "text",
              text: "Summarize the SSE reconnection strategy and circuit-breaker thresholds.",
            },
          ],
          createdAt: new Date(now - 4 * day),
        },
        {
          id: "msg-sse-a1",
          role: "assistant",
          content:
            "According to **Q4_Cloud_Architecture_Audit.pdf** [1][2], SSE streams emit monotonic event IDs and 15-second heartbeat frames so interrupted clients retain partial buffers and resume with full-jitter exponential backoff [1]. Upstream circuit breakers trip if LLM p99 latency exceeds **4.5s for 10 consecutive seconds**, failing over from `us-east-1` to `eu-central-1` in **180ms** [2].",
          parts: [
            {
              type: "text",
              text: "According to **Q4_Cloud_Architecture_Audit.pdf** [1][2], SSE streams emit monotonic event IDs and 15-second heartbeat frames so interrupted clients retain partial buffers and resume with full-jitter exponential backoff [1]. Upstream circuit breakers trip if LLM p99 latency exceeds **4.5s for 10 consecutive seconds**, failing over from `us-east-1` to `eu-central-1` in **180ms** [2].",
            },
          ],
          createdAt: new Date(now - 4 * day + hour),
        },
      ],
      ragChunksByMessageId: {},
      toolStepsByMessageId: {},
      attachmentsByMessageId: {},
    },
  ];
}
