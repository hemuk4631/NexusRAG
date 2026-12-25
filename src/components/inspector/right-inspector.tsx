"use client";

import * as React from "react";
import { BookMarked, Workflow, X } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { RagContextPanel } from "@/components/inspector/rag-context-panel";
import { AgentExecutionGraph } from "@/components/inspector/agent-execution-graph";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { InspectorTab } from "@/types/workspace";

export function RightInspector() {
  const sessions = useWorkspaceStore((s) => s.sessions);
  const activeSessionId = useWorkspaceStore((s) => s.activeSessionId);
  const activeInspectorTab = useWorkspaceStore((s) => s.activeInspectorTab);
  const setActiveInspectorTab = useWorkspaceStore((s) => s.setActiveInspectorTab);
  const activeMessageInspectorId = useWorkspaceStore((s) => s.activeMessageInspectorId);
  const setRightPanelOpen = useWorkspaceStore((s) => s.setRightPanelOpen);

  const activeSession = React.useMemo(
    () => sessions.find((s) => s.id === activeSessionId),
    [sessions, activeSessionId]
  );

  const targetMessageId = React.useMemo(() => {
    if (!activeSession) return null;
    if (activeMessageInspectorId) return activeMessageInspectorId;
    const reversed = [...activeSession.messages].reverse();
    const withData = reversed.find(
      (m) =>
        (activeSession.ragChunksByMessageId[m.id]?.length ?? 0) > 0 ||
        (activeSession.toolStepsByMessageId[m.id]?.length ?? 0) > 0
    );
    return withData?.id ?? null;
  }, [activeSession, activeMessageInspectorId]);

  const chunks =
    (activeSession && targetMessageId && activeSession.ragChunksByMessageId[targetMessageId]) || [];
  const toolSteps =
    (activeSession && targetMessageId && activeSession.toolStepsByMessageId[targetMessageId]) || [];

  return (
    <aside
      aria-label="RAG Context and Agent Execution Inspector"
      className="flex h-full flex-col border-l border-border bg-card/50"
    >
      <Tabs
        value={activeInspectorTab}
        onValueChange={(v) => setActiveInspectorTab(v as InspectorTab)}
        className="flex h-full flex-col"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
          <TabsList className="grid flex-1 grid-cols-2">
            <TabsTrigger value="rag">
              <BookMarked className="h-3.5 w-3.5" />
              <span>RAG Context</span>
              {chunks.length > 0 ? (
                <span className="rounded-full bg-primary/20 px-1.5 font-mono text-[10px] text-primary">
                  {chunks.length}
                </span>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="execution">
              <Workflow className="h-3.5 w-3.5" />
              <span>Execution</span>
              {toolSteps.length > 0 ? (
                <span className="rounded-full bg-emerald-500/20 px-1.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                  {toolSteps.length}
                </span>
              ) : null}
            </TabsTrigger>
          </TabsList>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setRightPanelOpen(false)}
            aria-label="Close inspector panel"
            title="Close Inspector (Esc)"
            className="h-7 w-7 shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>

        <TabsContent value="rag" className="min-h-0 flex-1 overflow-hidden">
          <RagContextPanel chunks={chunks} />
        </TabsContent>

        <TabsContent value="execution" className="min-h-0 flex-1 overflow-hidden">
          <AgentExecutionGraph steps={toolSteps} />
        </TabsContent>
      </Tabs>
    </aside>
  );
}
