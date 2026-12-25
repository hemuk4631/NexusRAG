"use client";

import * as React from "react";
import {
  Bot,
  Command,
  MessageSquare,
  Moon,
  PanelLeftClose,
  Plus,
  Settings,
  Sun,
  Trash2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MODEL_OPTIONS } from "@/lib/constants";
import { cn, getDateGroupLabel } from "@/lib/utils";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { ModelId, WorkspaceSession } from "@/types/workspace";

const GROUP_ORDER = ["Today", "Yesterday", "Previous 7 Days", "Older"];

export function LeftSidebar() {
  const sessions = useWorkspaceStore((s) => s.sessions);
  const activeSessionId = useWorkspaceStore((s) => s.activeSessionId);
  const preferences = useWorkspaceStore((s) => s.preferences);
  const createSession = useWorkspaceStore((s) => s.createSession);
  const selectSession = useWorkspaceStore((s) => s.selectSession);
  const deleteSession = useWorkspaceStore((s) => s.deleteSession);
  const updatePreferences = useWorkspaceStore((s) => s.updatePreferences);
  const setSettingsModalOpen = useWorkspaceStore((s) => s.setSettingsModalOpen);
  const setCommandPaletteOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const setLeftSidebarOpen = useWorkspaceStore((s) => s.setLeftSidebarOpen);

  const groupedSessions = React.useMemo(() => {
    const groups: Record<string, WorkspaceSession[]> = {};
    const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
    for (const session of sorted) {
      const label = getDateGroupLabel(session.updatedAt);
      if (!groups[label]) groups[label] = [];
      groups[label].push(session);
    }
    return GROUP_ORDER.filter((g) => (groups[g]?.length ?? 0) > 0).map((label) => ({
      label,
      items: groups[label] ?? [],
    }));
  }, [sessions]);

  const activeModel = MODEL_OPTIONS.find((m) => m.id === preferences.modelId) ?? MODEL_OPTIONS[0];

  return (
    <aside
      aria-label="Workspace Sessions and Model Configuration"
      className="flex h-full flex-col border-r border-border bg-card/50"
    >
      {/* Brand + New Thread */}
      <div className="border-b border-border p-3">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-foreground">NexusRAG</div>
              <div className="text-[10px] font-medium text-muted-foreground">
                Agentic Streaming Studio
              </div>
            </div>
          </div>

          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                updatePreferences({
                  theme: preferences.theme === "dark" ? "light" : "dark",
                })
              }
              aria-label={`Switch to ${preferences.theme === "dark" ? "light" : "dark"} theme`}
              title="Toggle Dark/Light Theme"
            >
              {preferences.theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLeftSidebarOpen(false)}
              aria-label="Collapse sessions sidebar"
              title="Collapse Sidebar (Ctrl+B)"
            >
              <PanelLeftClose className="h-4 w-4 text-muted-foreground" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            onClick={() => createSession()}
            className="flex-1 justify-start gap-2"
            size="sm"
          >
            <Plus className="h-4 w-4" />
            <span>New RAG Session</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Open command palette"
            title="Command Palette (Ctrl+K / Cmd+K)"
            className="px-2 font-mono text-[11px] text-muted-foreground"
          >
            <Command className="h-3 w-3" />
            <span>K</span>
          </Button>
        </div>
      </div>

      {/* Model Selector */}
      <div className="border-b border-border p-3">
        <label
          htmlFor="model-selector"
          className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
        >
          <span className="flex items-center gap-1">
            <Bot className="h-3 w-3" />
            Model Pipeline
          </span>
          {activeModel ? (
            <Badge variant="outline" className="font-mono text-[10px]">
              {activeModel.contextWindow}
            </Badge>
          ) : null}
        </label>

        <Select
          value={preferences.modelId}
          onValueChange={(val) => updatePreferences({ modelId: val as ModelId })}
        >
          <SelectTrigger id="model-selector" aria-label="Select AI Model">
            <SelectValue placeholder="Choose model" />
          </SelectTrigger>
          <SelectContent>
            {MODEL_OPTIONS.map((model) => (
              <SelectItem key={model.id} value={model.id}>
                <div className="flex flex-col">
                  <span className="font-medium">{model.label}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {model.provider} • {model.contextWindow}
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Session History Grouped by Date */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {groupedSessions.map((group) => (
          <div key={group.label} className="mb-3">
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((session) => {
                const isActive = session.id === activeSessionId;
                return (
                  <li key={session.id} className="group relative flex items-center">
                    <button
                      type="button"
                      onClick={() => selectSession(session.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 pr-8 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive
                          ? "bg-primary/15 font-semibold text-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-75" />
                      <span className="truncate">{session.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSession(session.id);
                      }}
                      aria-label={`Delete session ${session.title}`}
                      className="absolute right-1.5 rounded p-1 text-muted-foreground opacity-0 transition hover:bg-destructive/15 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Settings Footer */}
      <div className="border-t border-border p-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSettingsModalOpen(true)}
          className="w-full justify-between"
        >
          <span className="flex items-center gap-2">
            <Settings className="h-3.5 w-3.5" />
            <span>Workspace Settings</span>
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">
            T={preferences.temperature.toFixed(1)}
          </span>
        </Button>
      </div>
    </aside>
  );
}
