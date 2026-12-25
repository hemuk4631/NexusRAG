"use client";

import * as React from "react";
import { useChat } from "@ai-sdk/react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  AlertTriangle,
  ArrowDown,
  Download,
  FileJson,
  FileText,
  Gauge,
  PanelLeft,
  PanelRight,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChatInput } from "@/components/chat/chat-input";
import { MessageItem } from "@/components/chat/message-item";
import { MODEL_OPTIONS } from "@/lib/constants";
import { API_CONFIG, API_ENDPOINTS } from "@/services/api-client";
import {
  estimateTokenCount,
  exportSessionAsJson,
  exportSessionAsMarkdown,
  extractTextFromMessage,
  triggerFileDownload,
} from "@/lib/utils";
import { useWorkspaceStore } from "@/store/workspace-store";
import type {
  AttachmentItem,
  RagChunk,
  StreamAnnotation,
  ToolExecutionStep,
  WorkspaceSession,
} from "@/types/workspace";

interface ChatPanelProps {
  session: WorkspaceSession;
}

function isStreamAnnotation(val: unknown): val is StreamAnnotation {
  if (typeof val !== "object" || val === null) return false;
  const candidate = val as { type?: unknown };
  return (
    candidate.type === "rag-context" ||
    candidate.type === "tool-step" ||
    candidate.type === "telemetry"
  );
}

export function ChatPanel({ session }: ChatPanelProps) {
  const preferences = useWorkspaceStore((s) => s.preferences);
  const leftSidebarOpen = useWorkspaceStore((s) => s.leftSidebarOpen);
  const rightPanelOpen = useWorkspaceStore((s) => s.rightPanelOpen);
  const toggleLeftSidebar = useWorkspaceStore((s) => s.toggleLeftSidebar);
  const toggleRightPanel = useWorkspaceStore((s) => s.toggleRightPanel);
  const syncSessionMessages = useWorkspaceStore((s) => s.syncSessionMessages);
  const setMessageRagChunks = useWorkspaceStore((s) => s.setMessageRagChunks);
  const setMessageToolSteps = useWorkspaceStore((s) => s.setMessageToolSteps);
  const setMessageAttachments = useWorkspaceStore((s) => s.setMessageAttachments);
  const clearActiveSessionMessages = useWorkspaceStore((s) => s.clearActiveSessionMessages);
  const focusCitation = useWorkspaceStore((s) => s.focusCitation);
  const setActiveMessageInspectorId = useWorkspaceStore((s) => s.setActiveMessageInspectorId);
  const setActiveInspectorTab = useWorkspaceStore((s) => s.setActiveInspectorTab);
  const setRightPanelOpen = useWorkspaceStore((s) => s.setRightPanelOpen);
  const telemetry = useWorkspaceStore((s) => s.telemetry);
  const setTelemetry = useWorkspaceStore((s) => s.setTelemetry);
  const setStreamStatus = useWorkspaceStore((s) => s.setStreamStatus);
  const setSettingsModalOpen = useWorkspaceStore((s) => s.setSettingsModalOpen);

  const pendingAttachmentsRef = React.useRef<AttachmentItem[]>([]);
  const streamStartRef = React.useRef<number | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const [userScrolledUp, setUserScrolledUp] = React.useState(false);

  const {
    messages,
    input,
    setInput,
    append,
    reload,
    stop,
    setMessages,
    status,
    error,
  } = useChat({
    id: session.id,
    // TODO(backend): Set `NEXT_PUBLIC_CHAT_STREAM_URL` (or `NEXT_PUBLIC_API_BASE_URL`)
    // in `.env.local` to stream from your real backend instead of the mock stub.
    // See `docs/BACKEND_INTEGRATION.md` for SSE & tool-call payload contracts.
    api: API_ENDPOINTS.chatStream,
    initialMessages: session.messages,
    maxSteps: 4,
    experimental_throttle: 45,
    body: {
      modelId: preferences.modelId,
      systemPrompt: preferences.systemPrompt,
      temperature: preferences.temperature,
      topKChunks: preferences.topKChunks,
      simulateNetworkDrop: preferences.simulateNetworkDrop,
    },
    onResponse: () => {
      streamStartRef.current = performance.now();
      setStreamStatus("streaming");
    },
    onFinish: () => {
      setStreamStatus("idle");
    },
    onError: () => {
      setStreamStatus("error");
    },
  });

  const isStreaming = status === "submitted" || status === "streaming";

  // Sync messages to Zustand + IndexedDB only when messages actually change
  React.useEffect(() => {
    if (messages === session.messages) return;
    if (
      messages.length === session.messages.length &&
      messages.every((m, idx) => m.id === session.messages[idx]?.id && m.content === session.messages[idx]?.content)
    ) {
      return;
    }
    syncSessionMessages(session.id, messages);
  }, [messages, session.id, session.messages, syncSessionMessages]);

  // Extract live RAG chunks and tool execution steps from Vercel AI SDK message annotations
  React.useEffect(() => {
    for (const msg of messages) {
      if (msg.role !== "assistant" || !Array.isArray(msg.annotations)) continue;

      let latestChunks: RagChunk[] | null = null;
      const stepMap = new Map<string, ToolExecutionStep>();

      for (const rawAnn of msg.annotations) {
        if (!isStreamAnnotation(rawAnn)) continue;
        if (rawAnn.type === "rag-context" && Array.isArray(rawAnn.chunks)) {
          latestChunks = rawAnn.chunks;
        }
        if (rawAnn.type === "tool-step" && rawAnn.step) {
          stepMap.set(rawAnn.step.id, rawAnn.step);
        }
      }

      if (latestChunks) {
        setMessageRagChunks(session.id, msg.id, latestChunks);
      }
      if (stepMap.size > 0) {
        setMessageToolSteps(session.id, msg.id, Array.from(stepMap.values()));
      }
    }
  }, [messages, session.id, setMessageRagChunks, setMessageToolSteps]);

  // Live Tokens/Sec Telemetry calculation
  React.useEffect(() => {
    if (!isStreaming) return;
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    if (!lastAssistant || streamStartRef.current === null) return;

    const text = extractTextFromMessage(lastAssistant);
    const tokens = estimateTokenCount(text);
    const elapsedMs = Math.max(100, performance.now() - streamStartRef.current);
    const tps = Number((tokens / (elapsedMs / 1000)).toFixed(1));

    setTelemetry({
      tokensPerSec: tps,
      totalTokens: tokens,
      elapsedMs: Math.round(elapsedMs),
    });
  }, [isStreaming, messages, setTelemetry]);

  // Virtualized List for 60 FPS scrolling on large threads
  const rowVirtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => 220,
    overscan: 4,
  });

  // Smart auto-scroll detection
  const handleScroll = React.useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setUserScrolledUp(distanceFromBottom > 96);
  }, []);

  const scrollToBottom = React.useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setUserScrolledUp(false);
  }, []);

  // Auto-scroll while streaming unless user scrolled up
  React.useEffect(() => {
    if (userScrolledUp) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, userScrolledUp]);

  const handleSend = async (attachments: AttachmentItem[]) => {
    const content = input.trim();
    if (!content && attachments.length === 0) return;

    pendingAttachmentsRef.current = attachments;
    const messageId = `user-${Date.now()}`;
    if (attachments.length > 0) {
      setMessageAttachments(session.id, messageId, attachments);
    }

    setInput("");
    setUserScrolledUp(false);
    streamStartRef.current = performance.now();
    setTelemetry({ tokensPerSec: 0, totalTokens: 0, elapsedMs: 0 });
    setStreamStatus("connecting");

    await append(
      {
        id: messageId,
        role: "user",
        content: content || `Analyze attached files: ${attachments.map((a) => a.name).join(", ")}`,
      },
      {
        body: {
          modelId: preferences.modelId,
          systemPrompt: preferences.systemPrompt,
          temperature: preferences.temperature,
          topKChunks: preferences.topKChunks,
          simulateNetworkDrop: preferences.simulateNetworkDrop,
          attachments,
        },
      }
    );
  };

  const handleRetry = () => {
    streamStartRef.current = performance.now();
    setStreamStatus("connecting");
    void reload({
      body: {
        modelId: preferences.modelId,
        systemPrompt: preferences.systemPrompt,
        temperature: preferences.temperature,
        topKChunks: preferences.topKChunks,
        simulateNetworkDrop: false,
        attachments: pendingAttachmentsRef.current,
      },
    });
  };

  const handleClear = () => {
    stop();
    setMessages([]);
    clearActiveSessionMessages();
  };

  const handleInspectMessage = React.useCallback(
    (messageId: string, tab: "rag" | "execution") => {
      setRightPanelOpen(true);
      setActiveInspectorTab(tab);
      setActiveMessageInspectorId(messageId);
    },
    [setActiveInspectorTab, setActiveMessageInspectorId, setRightPanelOpen]
  );

  const activeModelLabel =
    MODEL_OPTIONS.find((m) => m.id === preferences.modelId)?.label ?? preferences.modelId;

  const slug = session.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "rag-session";

  return (
    <div className="relative flex h-full flex-col bg-background">
      {/* Sticky Thread Header */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/90 px-4 py-2.5 backdrop-blur">
        <div className="flex min-w-0 items-center gap-2">
          {!leftSidebarOpen ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleLeftSidebar}
              aria-label="Expand sessions sidebar"
              title="Open Sidebar (Ctrl+B)"
            >
              <PanelLeft className="h-4 w-4" />
            </Button>
          ) : null}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-foreground">{session.title}</h1>
              <Badge variant="secondary" className="hidden sm:inline-flex">
                {activeModelLabel}
              </Badge>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(true)}
                className="hidden md:inline-flex"
                title="View backend integration status & workspace settings"
              >
                <Badge variant={API_CONFIG.useMockApi ? "warning" : "success"}>
                  {API_CONFIG.useMockApi ? "Mock API Mode" : "Live Backend"}
                </Badge>
              </button>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <span>{messages.length} messages</span>
              <span>•</span>
              <span className="font-mono">T={preferences.temperature.toFixed(1)}</span>
              {preferences.simulateNetworkDrop ? (
                <Badge variant="warning" className="ml-1">
                  Drop Sim Active
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Live Streaming Telemetry Pill */}
          <div
            aria-label="Streaming rate telemetry"
            className="hidden items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 font-mono text-[11px] text-muted-foreground md:flex"
          >
            <Gauge
              className={
                isStreaming ? "h-3.5 w-3.5 animate-pulse text-emerald-500" : "h-3.5 w-3.5"
              }
            />
            <span className="font-semibold text-foreground">
              {telemetry.tokensPerSec > 0 ? `${telemetry.tokensPerSec} tok/s` : "Ready"}
            </span>
            {telemetry.totalTokens > 0 ? (
              <span className="text-[10px]">({telemetry.totalTokens} tok)</span>
            ) : null}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="xs" aria-label="Export conversation">
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() =>
                  triggerFileDownload(
                    `${slug}.md`,
                    exportSessionAsMarkdown({ ...session, messages }),
                    "text/markdown;charset=utf-8"
                  )
                }
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Export as Markdown (.md)</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  triggerFileDownload(
                    `${slug}.json`,
                    exportSessionAsJson({ ...session, messages }),
                    "application/json;charset=utf-8"
                  )
                }
              >
                <FileJson className="h-3.5 w-3.5" />
                <span>Export as JSON (.json)</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleClear}
            aria-label="Clear active thread"
            title="Clear thread (/clear)"
          >
            <Trash2 className="h-4 w-4 text-muted-foreground" />
          </Button>

          {!rightPanelOpen ? (
            <Button
              variant="outline"
              size="xs"
              onClick={toggleRightPanel}
              aria-label="Open RAG Context and Execution Inspector"
              title="Open Inspector (Ctrl+I)"
              className="gap-1.5"
            >
              <PanelRight className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Inspector</span>
            </Button>
          ) : null}
        </div>
      </header>

      {/* Screen Reader Live Region for Streaming Status */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {isStreaming
          ? `Assistant is streaming response at ${telemetry.tokensPerSec} tokens per second.`
          : error
          ? `Stream interrupted: ${error.message}`
          : "Chat ready."}
      </div>

      {/* Virtualized Scrollable Chat Container */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="relative flex-1 overflow-y-auto"
      >
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center px-6 text-center">
            <div className="mb-3 rounded-2xl border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-xs font-semibold text-primary">
              Streaming AI UI • Typed Backend Contracts • Mock Mode
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Ask the sample corpus anything
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              4 fixture documents power the mock streaming API out of the box. Try{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                /rag
              </code>{" "}
              or{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                /tool
              </code>{" "}
              or pick a template below to stream charts, tables, and runnable code.
            </p>
          </div>
        ) : (
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const msg = messages[virtualRow.index];
              if (!msg) return null;
              const isLastAssistant =
                isStreaming &&
                virtualRow.index === messages.length - 1 &&
                msg.role === "assistant";
              return (
                <div
                  key={msg.id}
                  data-index={virtualRow.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  <MessageItem
                    message={msg}
                    isStreamingLast={isLastAssistant}
                    ragChunks={session.ragChunksByMessageId[msg.id] ?? []}
                    toolSteps={session.toolStepsByMessageId[msg.id] ?? []}
                    attachments={session.attachmentsByMessageId[msg.id] ?? []}
                    onCitationClick={(idx, msgId) => focusCitation(idx, msgId)}
                    onInspectMessage={handleInspectMessage}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inline Stream Error / Drop Fallback with Retry */}
      {error ? (
        <div
          role="alert"
          className="mx-auto mb-2 flex w-[calc(100%-2rem)] max-w-4xl items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs text-destructive dark:text-red-200"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              <strong>Stream Interrupted:</strong> {error.message}. Partial tokens have been
              preserved.
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setSettingsModalOpen(true)}
            >
              Settings
            </Button>
            <Button variant="outline" size="xs" onClick={handleRetry} className="gap-1.5">
              <RefreshCw className="h-3 w-3" />
              <span>Retry</span>
            </Button>
          </div>
        </div>
      ) : null}

      {/* Floating Scroll to Bottom Button */}
      {userScrolledUp && messages.length > 0 ? (
        <div className="pointer-events-none absolute bottom-32 left-1/2 z-20 -translate-x-1/2">
          <Button
            size="xs"
            variant="secondary"
            onClick={scrollToBottom}
            aria-label="Scroll to latest message"
            className="pointer-events-auto gap-1.5 rounded-full border border-border shadow-lg"
          >
            <ArrowDown className="h-3.5 w-3.5" />
            <span>{isStreaming ? "Resume live scroll" : "Scroll to bottom"}</span>
          </Button>
        </div>
      ) : null}

      <ChatInput
        input={input}
        onInputChange={setInput}
        onSubmit={handleSend}
        onClearCommand={handleClear}
        isStreaming={isStreaming}
        onStop={stop}
      />
    </div>
  );
}
