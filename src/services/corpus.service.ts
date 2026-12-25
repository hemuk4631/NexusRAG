import { PRELOADED_DOCUMENTS } from "@/lib/mock-vector-store";
import { API_CONFIG, API_ENDPOINTS, apiFetchJson } from "@/services/api-client";
import type { CorpusCatalogDTO, DocumentUploadResponseDTO } from "@/types/workspace";

/**
 * Fetches the indexed document corpus displayed in the RAG Context Inspector.
 *
 * Currently returns local mock fixtures so the UI works standalone.
 *
 * TODO(backend): Implement `GET /v1/corpus` returning `CorpusCatalogDTO`:
 * ```json
 * {
 *   "documents": [{ "id": "...", "title": "...", "filename": "...", "fileType": "pdf", "pageCount": 24, "updatedAt": "2026-12-10", "summary": "...", "tags": [] }],
 *   "totalChunks": 148,
 *   "indexEngine": "pgvector HNSW + BM25",
 *   "embeddingDimensions": 1536,
 *   "lastSyncedAt": "2026-12-24T10:00:00.000Z"
 * }
 * ```
 * Then set `NEXT_PUBLIC_USE_MOCK_API=false` and `NEXT_PUBLIC_API_BASE_URL` in `.env.local`.
 */
export async function fetchCorpusCatalog(): Promise<CorpusCatalogDTO> {
  if (!API_CONFIG.useMockApi) {
    return apiFetchJson<CorpusCatalogDTO>(API_ENDPOINTS.corpusCatalog, {
      method: "GET",
    });
  }

  // Simulated network delay so TanStack Query loading skeletons are testable in dev
  await new Promise((resolve) => setTimeout(resolve, 180));

  return {
    documents: PRELOADED_DOCUMENTS,
    totalChunks: 8,
    indexEngine: "Mock Corpus (HNSW + BM25 contract preview)",
    embeddingDimensions: 1536,
    lastSyncedAt: new Date().toISOString(),
  };
}

/**
 * Placeholder upload helper for sending user-attached files to the backend
 * ingestion pipeline (OCR -> chunking -> embedding -> vector DB upsert).
 *
 * TODO(backend): Replace with a two-step presigned URL flow for large PDFs:
 *   1. `POST /v1/documents/upload` -> returns `{ documentId, uploadUrl, status: "queued" }`
 *   2. `PUT <uploadUrl>` directly to S3 / GCS from the browser
 *   3. Poll `GET /v1/documents/:id/status` (or subscribe via SSE/WebSocket) until `"indexed"`
 */
export async function requestDocumentIngestion(
  file: File
): Promise<DocumentUploadResponseDTO> {
  if (!API_CONFIG.useMockApi) {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(API_ENDPOINTS.documentUpload, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      throw new Error(`Upload failed (${res.status}): ${res.statusText}`);
    }
    return (await res.json()) as DocumentUploadResponseDTO;
  }

  return {
    documentId: `mock-doc-${Date.now()}`,
    filename: file.name,
    status: "indexed",
    chunksCreated: 1,
    note: "Parsed locally in browser for demo preview. No file was uploaded to a server.",
  };
}
