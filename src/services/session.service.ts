import { API_CONFIG, API_ENDPOINTS, apiFetchJson } from "@/services/api-client";
import { loadPersistedSessions, savePersistedSessions } from "@/lib/storage";
import type { WorkspaceSession } from "@/types/workspace";

/**
 * Persistence adapter for chat sessions.
 *
 * Currently backed by client-side IndexedDB (with LocalStorage fallback) so the
 * workspace persists across reloads with zero backend database.
 *
 * TODO(backend): Implement REST endpoints to enable cross-device sync & auth:
 *   - `GET    /v1/sessions`            -> `WorkspaceSession[]` (supports pagination)
 *   - `POST   /v1/sessions`            -> create a new session server-side
 *   - `PATCH  /v1/sessions/:id`        -> rename / append messages / update metadata
 *   - `DELETE /v1/sessions/:id`        -> delete session and associated vectors
 *
 * Tip: When migrating to a real backend, move session fetching into TanStack Query
 * hooks with optimistic updates while keeping Zustand strictly for UI layout state.
 */
export async function fetchSessions(): Promise<WorkspaceSession[] | null> {
  if (!API_CONFIG.useMockApi) {
    return apiFetchJson<WorkspaceSession[]>(API_ENDPOINTS.sessions, {
      method: "GET",
    });
  }
  return loadPersistedSessions();
}

export async function persistSessions(sessions: WorkspaceSession[]): Promise<void> {
  if (!API_CONFIG.useMockApi) {
    // TODO(backend): Replace full-array sync with granular POST/PATCH/DELETE mutations
    // triggered per user action rather than serializing all sessions on every chunk.
    await apiFetchJson<void>(API_ENDPOINTS.sessions, {
      method: "PUT",
      body: JSON.stringify({ sessions }),
    });
    return;
  }
  await savePersistedSessions(sessions);
}
