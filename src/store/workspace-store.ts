"use client";

import { create } from "zustand";
import type { UIMessage } from "@ai-sdk/ui-utils";
import type {
  AttachmentItem,
  InspectorTab,
  ModelId,
  RagChunk,
  StreamStatus,
  StreamTelemetry,
  ToolExecutionStep,
  WorkspacePreferences,
  WorkspaceSession,
} from "@/types/workspace";
import { DEFAULT_PREFERENCES } from "@/lib/constants";
import { createSeedSessions } from "@/lib/seed-sessions";
import { fetchSessions, persistSessions } from "@/services/session.service";
import { loadPersistedPreferences, savePersistedPreferences } from "@/lib/storage";
import { extractTextFromMessage } from "@/lib/utils";

interface WorkspaceState {
  hydrated: boolean;
  sessions: WorkspaceSession[];
  activeSessionId: string;
  preferences: WorkspacePreferences;

  // UI Layout state
  leftSidebarOpen: boolean;
  rightPanelOpen: boolean;
  activeInspectorTab: InspectorTab;
  commandPaletteOpen: boolean;
  settingsModalOpen: boolean;

  // Inspector & Citation linking
  highlightedChunkId: string | null;
  activeMessageInspectorId: string | null;

  // Live streaming telemetry
  streamStatus: StreamStatus;
  telemetry: StreamTelemetry;
  lastError: string | null;

  // Actions
  hydrate: () => Promise<void>;
  createSession: (modelId?: ModelId) => string;
  selectSession: (sessionId: string) => void;
  deleteSession: (sessionId: string) => void;
  clearActiveSessionMessages: () => void;
  syncSessionMessages: (sessionId: string, messages: UIMessage[]) => void;
  setMessageRagChunks: (sessionId: string, messageId: string, chunks: RagChunk[]) => void;
  setMessageToolSteps: (sessionId: string, messageId: string, steps: ToolExecutionStep[]) => void;
  setMessageAttachments: (sessionId: string, messageId: string, attachments: AttachmentItem[]) => void;

  // UI Toggles
  setLeftSidebarOpen: (open: boolean) => void;
  toggleLeftSidebar: () => void;
  setRightPanelOpen: (open: boolean) => void;
  toggleRightPanel: () => void;
  setActiveInspectorTab: (tab: InspectorTab) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setSettingsModalOpen: (open: boolean) => void;

  // Citation & Inspector focus
  focusCitation: (citationIndex: number, messageId?: string) => void;
  setHighlightedChunkId: (chunkId: string | null) => void;
  setActiveMessageInspectorId: (messageId: string | null) => void;

  // Preferences & Stream state
  updatePreferences: (patch: Partial<WorkspacePreferences>) => void;
  setStreamStatus: (status: StreamStatus) => void;
  setTelemetry: (patch: Partial<StreamTelemetry>) => void;
  setLastError: (err: string | null) => void;
}

const initialSeed = createSeedSessions();

function deriveSessionTitle(messages: UIMessage[], fallback: string): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return fallback;
  const raw = extractTextFromMessage(firstUser)
    .replace(/^\/(rag|tool|clear)\s*/i, "")
    .trim();
  if (!raw) return fallback;
  return raw.length > 46 ? `${raw.slice(0, 46)}…` : raw;
}

const VALID_MODEL_IDS = new Set<ModelId>([
  "gemini-3.1-flash-lite",
  "groq-gpt-oss-20b",
  "groq-gpt-oss-120b",
  "openrouter-free",
  "local-rag-agent",
]);

function normalizeModelId(id: string | undefined): ModelId {
  if (id && VALID_MODEL_IDS.has(id as ModelId)) {
    return id as ModelId;
  }
  return DEFAULT_PREFERENCES.modelId;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  hydrated: false,
  sessions: initialSeed,
  activeSessionId: initialSeed[0]?.id ?? "session-finops-flagship",
  preferences: DEFAULT_PREFERENCES,

  leftSidebarOpen: true,
  rightPanelOpen: true,
  activeInspectorTab: "rag",
  commandPaletteOpen: false,
  settingsModalOpen: false,

  highlightedChunkId: null,
  activeMessageInspectorId: null,

  streamStatus: "idle",
  telemetry: {
    tokensPerSec: 0,
    totalTokens: 0,
    elapsedMs: 0,
    firstTokenMs: null,
  },
  lastError: null,

  hydrate: async () => {
    if (get().hydrated) return;
    const [persistedSessions, persistedPrefs] = await Promise.all([
      fetchSessions(),
      loadPersistedPreferences(),
    ]);

    const nextSessions =
      persistedSessions && persistedSessions.length > 0 ? persistedSessions : createSeedSessions();

    const isLegacyRestrictivePrompt = persistedPrefs.systemPrompt.includes(
      "principal AI systems architect. Always ground claims in retrieved vector chunks"
    );

    // Strip any legacy fields (e.g., previously saved apiKey) when hydrating from browser storage
    const normalizedPrefs: WorkspacePreferences = {
      modelId: normalizeModelId(persistedPrefs.modelId),
      systemPrompt: isLegacyRestrictivePrompt
        ? DEFAULT_PREFERENCES.systemPrompt
        : persistedPrefs.systemPrompt,
      temperature: persistedPrefs.temperature,
      maxTokens: persistedPrefs.maxTokens,
      theme: persistedPrefs.theme,
      simulateNetworkDrop: persistedPrefs.simulateNetworkDrop,
      topKChunks: persistedPrefs.topKChunks,
    };

    if (isLegacyRestrictivePrompt || "apiKey" in persistedPrefs) {
      void savePersistedPreferences(normalizedPrefs);
    }

    set({
      hydrated: true,
      sessions: nextSessions,
      activeSessionId: nextSessions[0]?.id ?? "session-finops-flagship",
      preferences: normalizedPrefs,
    });
  },

  createSession: (modelId) => {
    const id = `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const chosenModel = modelId ?? get().preferences.modelId;
    const newSession: WorkspaceSession = {
      id,
      title: "New Agentic RAG Thread",
      modelId: chosenModel,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      ragChunksByMessageId: {},
      toolStepsByMessageId: {},
      attachmentsByMessageId: {},
    };
    const nextSessions = [newSession, ...get().sessions];
    set({
      sessions: nextSessions,
      activeSessionId: id,
      activeMessageInspectorId: null,
      highlightedChunkId: null,
      lastError: null,
    });
    void persistSessions(nextSessions);
    return id;
  },

  selectSession: (sessionId) => {
    set({
      activeSessionId: sessionId,
      activeMessageInspectorId: null,
      highlightedChunkId: null,
      lastError: null,
    });
  },

  deleteSession: (sessionId) => {
    const remaining = get().sessions.filter((s) => s.id !== sessionId);
    let nextSessions = remaining;
    if (nextSessions.length === 0) {
      const freshId = `session-${Date.now()}`;
      nextSessions = [
        {
          id: freshId,
          title: "New Agentic RAG Thread",
          modelId: get().preferences.modelId,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [],
          ragChunksByMessageId: {},
          toolStepsByMessageId: {},
          attachmentsByMessageId: {},
        },
      ];
    }
    const nextActive =
      get().activeSessionId === sessionId ? (nextSessions[0]?.id ?? "") : get().activeSessionId;

    set({
      sessions: nextSessions,
      activeSessionId: nextActive,
      activeMessageInspectorId: null,
      highlightedChunkId: null,
    });
    void persistSessions(nextSessions);
  },

  clearActiveSessionMessages: () => {
    const activeId = get().activeSessionId;
    const nextSessions = get().sessions.map((session) =>
      session.id === activeId
        ? {
            ...session,
            title: "Cleared Thread",
            updatedAt: Date.now(),
            messages: [],
            ragChunksByMessageId: {},
            toolStepsByMessageId: {},
            attachmentsByMessageId: {},
          }
        : session
    );
    set({
      sessions: nextSessions,
      activeMessageInspectorId: null,
      highlightedChunkId: null,
      lastError: null,
    });
    void persistSessions(nextSessions);
  },

  syncSessionMessages: (sessionId, messages) => {
    const nextSessions = get().sessions.map((session) => {
      if (session.id !== sessionId) return session;
      return {
        ...session,
        title:
          session.title === "New Agentic RAG Thread" || session.title === "Cleared Thread"
            ? deriveSessionTitle(messages, session.title)
            : session.title,
        updatedAt: Date.now(),
        messages,
      };
    });
    set({ sessions: nextSessions });
    void persistSessions(nextSessions);
  },

  setMessageRagChunks: (sessionId, messageId, chunks) => {
    const nextSessions = get().sessions.map((session) => {
      if (session.id !== sessionId) return session;
      return {
        ...session,
        ragChunksByMessageId: {
          ...session.ragChunksByMessageId,
          [messageId]: chunks,
        },
      };
    });
    set({
      sessions: nextSessions,
      activeMessageInspectorId: messageId,
    });
    void persistSessions(nextSessions);
  },

  setMessageToolSteps: (sessionId, messageId, steps) => {
    const nextSessions = get().sessions.map((session) => {
      if (session.id !== sessionId) return session;
      return {
        ...session,
        toolStepsByMessageId: {
          ...session.toolStepsByMessageId,
          [messageId]: steps,
        },
      };
    });
    set({
      sessions: nextSessions,
      activeMessageInspectorId: messageId,
    });
    void persistSessions(nextSessions);
  },

  setMessageAttachments: (sessionId, messageId, attachments) => {
    const nextSessions = get().sessions.map((session) => {
      if (session.id !== sessionId) return session;
      return {
        ...session,
        attachmentsByMessageId: {
          ...session.attachmentsByMessageId,
          [messageId]: attachments,
        },
      };
    });
    set({ sessions: nextSessions });
    void persistSessions(nextSessions);
  },

  setLeftSidebarOpen: (open) => set({ leftSidebarOpen: open }),
  toggleLeftSidebar: () => set((s) => ({ leftSidebarOpen: !s.leftSidebarOpen })),
  setRightPanelOpen: (open) => set({ rightPanelOpen: open }),
  toggleRightPanel: () => set((s) => ({ rightPanelOpen: !s.rightPanelOpen })),
  setActiveInspectorTab: (tab) => set({ activeInspectorTab: tab }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setSettingsModalOpen: (open) => set({ settingsModalOpen: open }),

  focusCitation: (citationIndex, messageId) => {
    const state = get();
    const session = state.sessions.find((s) => s.id === state.activeSessionId);
    if (!session) return;

    const targetMessageId =
      messageId ??
      state.activeMessageInspectorId ??
      [...session.messages].reverse().find((m) => (session.ragChunksByMessageId[m.id]?.length ?? 0) > 0)?.id ??
      null;

    if (!targetMessageId) return;
    const chunks = session.ragChunksByMessageId[targetMessageId] ?? [];
    const matched = chunks.find((c) => c.citationIndex === citationIndex) ?? chunks[0];

    set({
      rightPanelOpen: true,
      activeInspectorTab: "rag",
      activeMessageInspectorId: targetMessageId,
      highlightedChunkId: matched?.id ?? null,
    });
  },

  setHighlightedChunkId: (chunkId) => set({ highlightedChunkId: chunkId }),
  setActiveMessageInspectorId: (messageId) => set({ activeMessageInspectorId: messageId }),

  updatePreferences: (patch) => {
    const nextPrefs: WorkspacePreferences = {
      ...get().preferences,
      ...patch,
    };
    const nextSessions = patch.modelId
      ? get().sessions.map((s) =>
          s.id === get().activeSessionId
            ? { ...s, modelId: patch.modelId ?? s.modelId }
            : s
        )
      : get().sessions;

    set({
      preferences: nextPrefs,
      sessions: nextSessions,
    });
    void savePersistedPreferences(nextPrefs);
    if (patch.modelId) {
      void persistSessions(nextSessions);
    }
  },

  setStreamStatus: (status) => set({ streamStatus: status }),
  setTelemetry: (patch) =>
    set((s) => ({
      telemetry: { ...s.telemetry, ...patch },
    })),
  setLastError: (err) => set({ lastError: err }),
}));
