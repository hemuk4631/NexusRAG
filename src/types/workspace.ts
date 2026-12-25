import type { UIMessage } from "@ai-sdk/ui-utils";

export type ModelId =
  | "gemini-3.1-flash-lite"
  | "groq-gpt-oss-20b"
  | "groq-gpt-oss-120b"
  | "openrouter-free"
  | "local-rag-agent";

export interface ModelOption {
  id: ModelId;
  label: string;
  provider: string;
  contextWindow: string;
  description: string;
  badge: string;
}

export type ThemeMode = "dark" | "light";

export type InspectorTab = "rag" | "execution";

export type StreamStatus =
  | "idle"
  | "connecting"
  | "streaming"
  | "tool-calling"
  | "error"
  | "interrupted";

export interface WorkspacePreferences {
  modelId: ModelId;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  theme: ThemeMode;
  simulateNetworkDrop: boolean;
  topKChunks: number;
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: "pdf" | "image" | "markdown" | "text";
  previewUrl?: string;
  extractedText?: string;
}

export interface RagDocument {
  id: string;
  title: string;
  filename: string;
  fileType: "pdf" | "markdown";
  pageCount: number;
  updatedAt: string;
  summary: string;
  tags: string[];
}

export interface RagChunk {
  id: string;
  citationIndex: number;
  documentId: string;
  documentTitle: string;
  filename: string;
  fileType: "pdf" | "markdown";
  section: string;
  pageNumber: number;
  similarityScore: number; // 0..1
  content: string;
  highlightedPassages: string[];
  tokenCount: number;
}

export type ToolExecutionStatus = "pending" | "executing" | "success" | "error";

export interface ToolExecutionStep {
  id: string;
  toolCallId: string;
  toolName: string;
  label: string;
  description: string;
  status: ToolExecutionStatus;
  startedAt: number;
  completedAt?: number;
  durationMs?: number;
  inputPayload: Record<string, unknown>;
  outputPayload?: Record<string, unknown>;
  errorMessage?: string;
}

export interface DataTableColumn {
  key: string;
  label: string;
  align?: "left" | "right" | "center";
  format?: "currency" | "percent" | "number" | "badge" | "text";
}

export interface DataTableRow {
  [key: string]: string | number | boolean;
}

export interface DataTableWidgetPayload {
  kind: "data-table";
  title: string;
  subtitle?: string;
  columns: DataTableColumn[];
  rows: DataTableRow[];
  summaryNote?: string;
}

export interface FinancialChartPoint {
  period: string;
  revenue: number;
  computeCost: number;
  marginPct: number;
  ragQueriesK: number;
}

export interface FinancialChartWidgetPayload {
  kind: "financial-chart";
  title: string;
  subtitle?: string;
  currency: string;
  series: FinancialChartPoint[];
  highlights: Array<{ label: string; value: string; delta: string; positive: boolean }>;
}

export interface CodePreviewWidgetPayload {
  kind: "code-preview";
  title: string;
  language: "typescript" | "python" | "javascript" | "sql";
  filename: string;
  code: string;
  explanation: string;
  benchmarks?: Array<{ metric: string; before: string; after: string }>;
}

export interface ImageComparisonWidgetPayload {
  kind: "image-comparison";
  title: string;
  subtitle?: string;
  beforeLabel: string;
  afterLabel: string;
  beforeMetrics: Array<{ label: string; value: string }>;
  afterMetrics: Array<{ label: string; value: string }>;
  variant: "pipeline-topology" | "latency-heatmap";
}

export type GenerativeUiPayload =
  | DataTableWidgetPayload
  | FinancialChartWidgetPayload
  | CodePreviewWidgetPayload
  | ImageComparisonWidgetPayload;

export interface StreamAnnotation {
  type: "rag-context" | "tool-step" | "telemetry";
  chunks?: RagChunk[];
  step?: ToolExecutionStep;
  tokensPerSec?: number;
  totalTokens?: number;
  elapsedMs?: number;
}

export interface WorkspaceSession {
  id: string;
  title: string;
  modelId: ModelId;
  createdAt: number;
  updatedAt: number;
  messages: UIMessage[];
  ragChunksByMessageId: Record<string, RagChunk[]>;
  toolStepsByMessageId: Record<string, ToolExecutionStep[]>;
  attachmentsByMessageId: Record<string, AttachmentItem[]>;
}

export interface PromptTemplate {
  id: string;
  title: string;
  category: "RAG" | "FinOps" | "Architecture" | "Code";
  prompt: string;
  description: string;
}

export interface SlashCommandDef {
  command: string;
  label: string;
  description: string;
  usage: string;
}

export interface StreamTelemetry {
  tokensPerSec: number;
  totalTokens: number;
  elapsedMs: number;
  firstTokenMs: number | null;
}

/* ---------------------------------------------------------------------------
 * Backend Integration DTO Contracts
 * ---------------------------------------------------------------------------
 * These interfaces define the exact JSON payloads expected from the future
 * backend service. See `docs/BACKEND_INTEGRATION.md` and `src/services/*`.
 */

export interface CorpusCatalogDTO {
  documents: RagDocument[];
  totalChunks: number;
  indexEngine: string;
  embeddingDimensions: number;
  lastSyncedAt: string;
}

export interface DocumentUploadResponseDTO {
  documentId: string;
  filename: string;
  status: "queued" | "processing" | "indexed" | "failed";
  chunksCreated?: number;
  /** Optional presigned S3/GCS URL for direct browser uploads of large PDFs. */
  uploadUrl?: string;
  note?: string;
}

export interface CodeExecutionRequestDTO {
  language: "python" | "sql";
  code: string;
  timeoutMs?: number;
}

export interface CodeExecutionResponseDTO {
  stdout: string;
  stderr: string;
  executionMs: number;
  exitCode: number;
  /** True when returned by the frontend mock sandbox instead of a real runtime. */
  isSimulated?: boolean;
}
