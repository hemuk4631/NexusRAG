/**
 * Client-side persistence layer using IndexedDB (with LocalStorage fallback).
 *
 * Keeps conversations and UI preferences persisted across page reloads without
 * requiring a backend database or authentication system.
 *
 * TODO(backend): Once user auth and server persistence are ready, migrate
 * session CRUD calls through `src/services/session.service.ts` (backed by
 * Postgres/MongoDB + REST endpoints) and keep this module strictly as an
 * offline cache / UI preferences store.
 */

import type { WorkspacePreferences, WorkspaceSession } from "@/types/workspace";
import { DEFAULT_PREFERENCES } from "@/lib/constants";

const DB_NAME = "nexus_rag_workspace_db";
const DB_VERSION = 1;
const STORE_NAME = "workspace_kv";
const SESSIONS_KEY = "sessions_v1";
const PREFS_KEY = "preferences_v1";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => {
      resolve((req.result as T | undefined) ?? null);
    };
    req.onerror = () => reject(req.error ?? new Error("IndexedDB read error"));
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error("IndexedDB write error"));
  });
}

export async function loadPersistedSessions(): Promise<WorkspaceSession[] | null> {
  if (typeof window === "undefined") return null;
  try {
    const fromIdb = await idbGet<WorkspaceSession[]>(SESSIONS_KEY);
    if (fromIdb && Array.isArray(fromIdb)) {
      return fromIdb;
    }
  } catch {
    // Fall back to localStorage cleanly
  }

  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as WorkspaceSession[]) : null;
  } catch {
    return null;
  }
}

export async function savePersistedSessions(sessions: WorkspaceSession[]): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await idbSet(SESSIONS_KEY, sessions);
  } catch {
    // Fallback below
  }
  try {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore quota errors
  }
}

export async function loadPersistedPreferences(): Promise<WorkspacePreferences> {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const fromIdb = await idbGet<Partial<WorkspacePreferences>>(PREFS_KEY);
    if (fromIdb) {
      return { ...DEFAULT_PREFERENCES, ...fromIdb };
    }
  } catch {
    // Fallback below
  }

  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<WorkspacePreferences>;
    return { ...DEFAULT_PREFERENCES, ...parsed };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export async function savePersistedPreferences(prefs: WorkspacePreferences): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await idbSet(PREFS_KEY, prefs);
  } catch {
    // Fallback below
  }
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors
  }
}
