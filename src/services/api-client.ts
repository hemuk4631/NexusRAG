/**
 * Centralized API endpoint configuration for the frontend workspace.
 *
 * By default the app runs in Mock API Mode so the UI can be developed, tested,
 * and showcased standalone without a backend server or API keys.
 *
 * TODO(backend): Once the backend service is deployed:
 *   1. Set `NEXT_PUBLIC_API_BASE_URL` in `.env.local` (e.g. `https://api.example.com`)
 *   2. Set `NEXT_PUBLIC_USE_MOCK_API=false`
 *   3. Wire your auth token provider inside `buildAuthHeaders()` below
 *   4. See `docs/BACKEND_INTEGRATION.md` for the full request/response & SSE contract
 */

const rawBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";

export const API_CONFIG = {
  /** Empty string keeps requests relative to the Next.js app (mock routes). */
  baseUrl: rawBaseUrl.replace(/\/+$/, ""),
  /** Controls whether service modules return mock fixtures instead of calling the live API. */
  useMockApi:
    process.env.NEXT_PUBLIC_USE_MOCK_API !== "false" || rawBaseUrl.length === 0,
} as const;

export const API_ENDPOINTS = {
  /**
   * POST — Streaming chat endpoint compatible with Vercel AI SDK Data Stream Protocol.
   * Currently served by the local mock stub at `src/app/api/chat/route.ts`.
   */
  chatStream:
    process.env.NEXT_PUBLIC_CHAT_STREAM_URL?.trim() ||
    (API_CONFIG.baseUrl ? `${API_CONFIG.baseUrl}/v1/chat/stream` : "/api/chat"),

  /** GET — Returns indexed knowledge corpus metadata for the RAG Inspector. */
  corpusCatalog: `${API_CONFIG.baseUrl}/v1/corpus`,

  /** POST — Uploads a PDF/Markdown/Image file (or requests a presigned upload URL). */
  documentUpload: `${API_CONFIG.baseUrl}/v1/documents/upload`,

  /** POST — Runs non-JS code snippets (e.g., Python/SQL) in an isolated backend sandbox. */
  sandboxExecute: `${API_CONFIG.baseUrl}/v1/sandbox/execute`,

  /** GET/POST/PATCH/DELETE — Server-persisted conversation threads (replaces IndexedDB). */
  sessions: `${API_CONFIG.baseUrl}/v1/sessions`,
} as const;

export class BackendApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly endpoint: string
  ) {
    super(message);
    this.name = "BackendApiError";
  }
}

/**
 * Shared header builder for all frontend API calls.
 *
 * TODO(backend): Attach your session/JWT token here (prefer HttpOnly cookies
 * for XSS protection, or read from your auth client SDK).
 */
export function buildApiHeaders(extra?: HeadersInit): HeadersInit {
  return {
    "Content-Type": "application/json",
    // Authorization: `Bearer ${getAccessToken()}`,
    ...extra,
  };
}

/**
 * Lightweight typed fetch wrapper used by `src/services/*` modules when
 * `API_CONFIG.useMockApi` is `false`.
 */
export async function apiFetchJson<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: buildApiHeaders(init?.headers),
    // credentials: "include", // TODO(backend): Enable when using HttpOnly session cookies
  });

  if (!response.ok) {
    let detail = response.statusText || "Request failed";
    try {
      const body = (await response.json()) as { message?: string; error?: string };
      detail = body.message ?? body.error ?? detail;
    } catch {
      // Keep statusText fallback when error body isn't JSON
    }
    throw new BackendApiError(detail, response.status, url);
  }

  return (await response.json()) as T;
}
