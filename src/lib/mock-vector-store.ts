/**
 * MOCK CORPUS & RETRIEVAL FIXTURES (Frontend Development & Showcase Only)
 *
 * Provides static sample documents and deterministic keyword/score matching so
 * the RAG Context Inspector, inline `[n]` citation jumping, and similarity
 * meters can be demonstrated without a real vector database.
 *
 * TODO(backend): Replace this module with real server-side retrieval powered by
 * a vector store (pgvector, Pinecone, Qdrant, Weaviate, or OpenSearch) plus
 * embedding generation, chunking, and tenant RBAC filtering.
 * See `src/services/corpus.service.ts` and `docs/BACKEND_INTEGRATION.md`.
 */

import type { AttachmentItem, RagChunk, RagDocument } from "@/types/workspace";
import { estimateTokenCount } from "@/lib/utils";

export interface IndexedVectorEntry {
  chunk: Omit<RagChunk, "citationIndex" | "similarityScore">;
  keywords: string[];
  embedding: number[];
}

export const PRELOADED_DOCUMENTS: RagDocument[] = [
  {
    id: "doc-finops-2026",
    title: "FinOps Telemetry & RAG Unit Economics Report",
    filename: "FinOps_Telemetry_Report_2026.pdf",
    fileType: "pdf",
    pageCount: 24,
    updatedAt: "2026-12-10",
    summary:
      "Quarterly breakdown of inference compute costs, semantic caching savings, p95 latency targets, and gross margin expansion across enterprise RAG clusters.",
    tags: ["finops", "cost", "latency", "margin", "telemetry"],
  },
  {
    id: "doc-rag-design",
    title: "Agentic RAG System Design & Hybrid Retrieval Spec",
    filename: "Agentic_RAG_System_Design.md",
    fileType: "markdown",
    pageCount: 14,
    updatedAt: "2026-12-14",
    summary:
      "Production specification for two-stage HNSW + BM25 reciprocal rank fusion, cross-encoder reranking, and deterministic tool orchestration.",
    tags: ["rag", "hnsw", "bm25", "reranking", "architecture"],
  },
  {
    id: "doc-cloud-audit",
    title: "Q4 Cloud Architecture & Streaming Resilience Audit",
    filename: "Q4_Cloud_Architecture_Audit.pdf",
    fileType: "pdf",
    pageCount: 31,
    updatedAt: "2026-11-28",
    summary:
      "Reliability engineering review covering SSE backpressure, token-bucket rate limiting, multi-region failover, and edge streaming.",
    tags: ["sse", "streaming", "reliability", "failover", "kubernetes"],
  },
  {
    id: "doc-security-playbook",
    title: "Zero-Trust Vector Security & Compliance Playbook",
    filename: "Security_Compliance_Playbook.md",
    fileType: "markdown",
    pageCount: 18,
    updatedAt: "2026-12-05",
    summary:
      "Tenant-isolated vector namespaces, pre-retrieval RBAC metadata filters, PII redaction pipelines, and SOC2 Type II audit controls.",
    tags: ["security", "rbac", "pii", "compliance", "soc2"],
  },
];

// Deterministic 16-dimension synthetic embedding generator
const CONCEPT_AXES: string[][] = [
  ["cost", "finops", "revenue", "margin", "spend", "price", "budget", "economics", "dollar", "q4", "q1"],
  ["latency", "p95", "p99", "ms", "fast", "speed", "throughput", "tokens", "fps", "performance"],
  ["rag", "vector", "embedding", "chunk", "retrieval", "semantic", "index", "cosine", "recall"],
  ["hnsw", "bm25", "hybrid", "rerank", "reranker", "cross-encoder", "fusion", "rrf"],
  ["agent", "tool", "orchestration", "graph", "step", "workflow", "planner", "function"],
  ["stream", "sse", "event", "backpressure", "abort", "retry", "reconnect", "chunked"],
  ["security", "rbac", "acl", "tenant", "isolation", "zero-trust", "auth", "permission"],
  ["pii", "redact", "encryption", "kms", "soc2", "compliance", "audit", "gdpr"],
  ["cache", "redis", "semantic-cache", "hit", "dedup", "memory"],
  ["gpu", "h100", "vllm", "quantization", "fp8", "batch", "inference"],
  ["code", "typescript", "python", "algorithm", "function", "benchmark", "script"],
  ["table", "chart", "metric", "report", "compare", "comparison", "delta"],
  ["pdf", "markdown", "parser", "ocr", "document", "overlap", "window"],
  ["failover", "region", "resilience", "circuit", "breaker", "sla", "uptime"],
  ["ui", "frontend", "react", "virtual", "scroll", "accessibility", "wcag"],
  ["database", "postgres", "pgvector", "qdrant", "pinecone", "sql"],
];

export function computeSyntheticEmbedding(text: string): number[] {
  const lower = text.toLowerCase();
  const raw = CONCEPT_AXES.map((axisTerms, idx) => {
    let score = 0.08 + ((idx % 3) * 0.01);
    for (const term of axisTerms) {
      if (lower.includes(term)) {
        score += 1.0;
      }
    }
    return score;
  });
  const norm = Math.sqrt(raw.reduce((sum, v) => sum + v * v, 0)) || 1;
  return raw.map((v) => Number((v / norm).toFixed(4)));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

const RAW_CHUNKS: Array<Omit<RagChunk, "citationIndex" | "similarityScore"> & { keywords: string[] }> = [
  {
    id: "chunk-finops-01",
    documentId: "doc-finops-2026",
    documentTitle: "FinOps Telemetry & RAG Unit Economics Report",
    filename: "FinOps_Telemetry_Report_2026.pdf",
    fileType: "pdf",
    section: "Section 2.1 — Inference Unit Economics & Margin Expansion",
    pageNumber: 6,
    tokenCount: 142,
    content:
      "Deploying semantic query caching (cosine threshold 0.94) alongside FP8 quantized vLLM serving reduced blended inference cost per 1K RAG requests from $4.82 in Q3 2025 to $1.94 in Q1 2026. Enterprise gross margin expanded from 64.2% to 78.6%, while monthly RAG query volume scaled 3.1x to 4.8M queries.",
    highlightedPassages: [
      "blended inference cost per 1K RAG requests from $4.82 in Q3 2025 to $1.94 in Q1 2026",
      "Enterprise gross margin expanded from 64.2% to 78.6%",
    ],
    keywords: ["finops", "cost", "margin", "q4", "q1", "revenue", "inference", "fp8", "cache", "unit economics"],
  },
  {
    id: "chunk-finops-02",
    documentId: "doc-finops-2026",
    documentTitle: "FinOps Telemetry & RAG Unit Economics Report",
    filename: "FinOps_Telemetry_Report_2026.pdf",
    fileType: "pdf",
    section: "Section 3.4 — Latency SLA & Streaming Throughput",
    pageNumber: 12,
    tokenCount: 128,
    content:
      "Time-to-First-Token (TTFT) dropped from 890ms to 245ms at p95 after moving vector pre-filtering into the edge gateway. Streaming output throughput stabilized at 94 tokens/sec under 2,500 concurrent SSE connections with zero dropped chunks.",
    highlightedPassages: [
      "Time-to-First-Token (TTFT) dropped from 890ms to 245ms at p95",
      "Streaming output throughput stabilized at 94 tokens/sec",
    ],
    keywords: ["latency", "ttft", "p95", "tokens", "throughput", "sse", "streaming", "sla"],
  },
  {
    id: "chunk-rag-01",
    documentId: "doc-rag-design",
    documentTitle: "Agentic RAG System Design & Hybrid Retrieval Spec",
    filename: "Agentic_RAG_System_Design.md",
    fileType: "markdown",
    section: "2. Two-Stage Hybrid Retrieval (HNSW + BM25 + Rerank)",
    pageNumber: 4,
    tokenCount: 156,
    content:
      "Single-pass dense retrieval misses exact identifier matches (SKU codes, error flags, API keys). Our pipeline executes parallel HNSW dense search (top-40, M=32, efSearch=128) and BM25 sparse retrieval (top-40), merges candidates via Reciprocal Rank Fusion (k=60), and applies a BGE cross-encoder reranker to select the final top-4 chunks.",
    highlightedPassages: [
      "parallel HNSW dense search (top-40, M=32, efSearch=128) and BM25 sparse retrieval",
      "Reciprocal Rank Fusion (k=60), and applies a BGE cross-encoder reranker",
    ],
    keywords: ["hnsw", "bm25", "hybrid", "rerank", "reranker", "rrf", "fusion", "rag", "vector", "recall"],
  },
  {
    id: "chunk-rag-02",
    documentId: "doc-rag-design",
    documentTitle: "Agentic RAG System Design & Hybrid Retrieval Spec",
    filename: "Agentic_RAG_System_Design.md",
    fileType: "markdown",
    section: "3. Semantic Chunking & Overlap Calibration",
    pageNumber: 8,
    tokenCount: 134,
    content:
      "Empirical evaluation across 1,200 enterprise PDFs shows 512-token chunks with 64-token sliding overlap maximize Recall@5 at 93.4% and MRR@10 at 0.86, outperforming 256-token fixed windows (84.1% Recall@5) while keeping context window bloat below 2,100 tokens per turn.",
    highlightedPassages: [
      "512-token chunks with 64-token sliding overlap maximize Recall@5 at 93.4%",
      "outperforming 256-token fixed windows (84.1% Recall@5)",
    ],
    keywords: ["chunk", "overlap", "512", "256", "recall", "mrr", "benchmark", "pdf", "python"],
  },
  {
    id: "chunk-cloud-01",
    documentId: "doc-cloud-audit",
    documentTitle: "Q4 Cloud Architecture & Streaming Resilience Audit",
    filename: "Q4_Cloud_Architecture_Audit.pdf",
    fileType: "pdf",
    section: "Section 4.2 — SSE Backpressure & Graceful Reconnection",
    pageNumber: 15,
    tokenCount: 148,
    content:
      "All AI streaming endpoints use Server-Sent Events (SSE) with monotonic event IDs and a 15-second heartbeat comment frame. On transient TCP resets or 429 rate limits, the client preserves partial token buffers and invokes exponential backoff with full-jitter retry from the last committed step.",
    highlightedPassages: [
      "Server-Sent Events (SSE) with monotonic event IDs",
      "preserves partial token buffers and invokes exponential backoff",
    ],
    keywords: ["sse", "stream", "retry", "reconnect", "rate limit", "429", "backpressure", "failover", "resilience"],
  },
  {
    id: "chunk-cloud-02",
    documentId: "doc-cloud-audit",
    documentTitle: "Q4 Cloud Architecture & Streaming Resilience Audit",
    filename: "Q4_Cloud_Architecture_Audit.pdf",
    fileType: "pdf",
    section: "Section 5.1 — Multi-Region Active-Active Failover",
    pageNumber: 21,
    tokenCount: 122,
    content:
      "Gateway circuit breakers trip when upstream LLM p99 latency exceeds 4.5s for 10 consecutive seconds, automatically routing traffic from us-east-1 to eu-central-1 within 180ms while keeping pgvector read replicas warm across both regions.",
    highlightedPassages: [
      "circuit breakers trip when upstream LLM p99 latency exceeds 4.5s",
      "routing traffic from us-east-1 to eu-central-1 within 180ms",
    ],
    keywords: ["failover", "circuit", "breaker", "region", "pgvector", "sla", "uptime", "latency"],
  },
  {
    id: "chunk-sec-01",
    documentId: "doc-security-playbook",
    documentTitle: "Zero-Trust Vector Security & Compliance Playbook",
    filename: "Security_Compliance_Playbook.md",
    fileType: "markdown",
    section: "1. Pre-Retrieval Tenant Isolation & RBAC Filtering",
    pageNumber: 3,
    tokenCount: 145,
    content:
      "Authorization predicates are pushed down into the HNSW index scan before similarity scoring (`tenant_id = $1 AND clearance_level <= $2`), preventing cross-tenant metadata leakage and eliminating post-filter empty result sets. Every vector partition is encrypted with customer-managed KMS keys.",
    highlightedPassages: [
      "Authorization predicates are pushed down into the HNSW index scan before similarity scoring",
      "encrypted with customer-managed KMS keys",
    ],
    keywords: ["security", "rbac", "tenant", "isolation", "acl", "kms", "encryption", "hnsw"],
  },
  {
    id: "chunk-sec-02",
    documentId: "doc-security-playbook",
    documentTitle: "Zero-Trust Vector Security & Compliance Playbook",
    filename: "Security_Compliance_Playbook.md",
    fileType: "markdown",
    section: "2. Streaming PII Redaction & SOC2 Audit Trail",
    pageNumber: 9,
    tokenCount: 130,
    content:
      "Before documents enter the chunker, a deterministic NER + regex scrubber masks SSNs, payment tokens, and API secrets with reversible vault tokens. Every retrieval event logs the SHA-256 query hash, matched chunk IDs, and actor role into an immutable SOC2 Type II audit ledger.",
    highlightedPassages: [
      "deterministic NER + regex scrubber masks SSNs, payment tokens, and API secrets",
      "immutable SOC2 Type II audit ledger",
    ],
    keywords: ["pii", "redact", "soc2", "compliance", "audit", "ner", "security", "gdpr"],
  },
];

const VECTOR_INDEX: IndexedVectorEntry[] = RAW_CHUNKS.map((entry) => ({
  chunk: {
    id: entry.id,
    documentId: entry.documentId,
    documentTitle: entry.documentTitle,
    filename: entry.filename,
    fileType: entry.fileType,
    section: entry.section,
    pageNumber: entry.pageNumber,
    content: entry.content,
    highlightedPassages: entry.highlightedPassages,
    tokenCount: entry.tokenCount,
  },
  keywords: entry.keywords,
  embedding: computeSyntheticEmbedding(`${entry.documentTitle} ${entry.section} ${entry.content} ${entry.keywords.join(" ")}`),
}));

const DOMAIN_TERMS = new Set([
  "finops",
  "rag",
  "hnsw",
  "bm25",
  "rerank",
  "reranker",
  "reranking",
  "rrf",
  "pgvector",
  "vllm",
  "fp8",
  "ttft",
  "sse",
  "rbac",
  "pii",
  "soc2",
  "kms",
  "failover",
  "telemetry",
  "chunk",
  "chunks",
  "chunking",
  "vector",
  "embedding",
  "embeddings",
  "recall",
  "mrr",
  "latency",
  "margin",
  "compliance",
  "playbook",
  "audit",
]);

export function shouldUseRagContext(
  query: string,
  userAttachments: AttachmentItem[] = []
): boolean {
  if (userAttachments.length > 0) return true;
  const trimmed = query.trim().toLowerCase();
  if (trimmed.startsWith("/rag")) return true;
  const tokens = trimmed.replace(/[^a-z0-9\s-]/g, " ").split(/\s+/);
  let hits = 0;
  for (const token of tokens) {
    if (DOMAIN_TERMS.has(token)) hits += 1;
  }
  return hits >= 1;
}

export function retrieveRelevantChunks(
  query: string,
  topK: number = 4,
  userAttachments: AttachmentItem[] = []
): RagChunk[] {
  const queryEmbedding = computeSyntheticEmbedding(query);
  const queryTokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);

  // Include any attached user documents dynamically into the candidate pool
  const dynamicEntries: IndexedVectorEntry[] = userAttachments
    .filter((att) => att.extractedText && att.extractedText.trim().length > 0)
    .map((att) => {
      const text = (att.extractedText ?? "").slice(0, 600);
      return {
        chunk: {
          id: `chunk-att-${att.id}`,
          documentId: `doc-att-${att.id}`,
          documentTitle: att.name,
          filename: att.name,
          fileType: att.kind === "pdf" ? "pdf" : "markdown",
          section: "Uploaded Context Attachment",
          pageNumber: 1,
          content: text,
          highlightedPassages: [text.slice(0, 140)],
          tokenCount: estimateTokenCount(text),
        },
        keywords: queryTokens.slice(0, 6),
        embedding: computeSyntheticEmbedding(`${att.name} ${text}`),
      };
    });

  const pool = [...dynamicEntries, ...VECTOR_INDEX];

  const scored = pool.map((entry) => {
    const cosine = cosineSimilarity(queryEmbedding, entry.embedding);
    let keywordHits = 0;
    const contentLower = entry.chunk.content.toLowerCase();
    for (const token of queryTokens) {
      if (entry.keywords.some((k) => k.includes(token) || token.includes(k))) {
        keywordHits += 1;
      } else if (contentLower.includes(token)) {
        keywordHits += 0.6;
      }
    }
    const bm25Boost = Math.min(0.24, keywordHits * 0.045);
    const attachmentBoost = entry.chunk.id.startsWith("chunk-att-") ? 0.14 : 0;
    const rawScore = Math.min(0.98, Math.max(0.58, cosine * 0.78 + bm25Boost + attachmentBoost));

    return {
      entry,
      score: Number(rawScore.toFixed(2)),
    };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, Math.max(1, topK)).map((item, idx) => ({
    ...item.entry.chunk,
    citationIndex: idx + 1,
    similarityScore: item.score,
  }));
}
