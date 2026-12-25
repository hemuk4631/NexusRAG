"use client";

import * as React from "react";
import {
  Bot,
  MessageSquarePlus,
  Moon,
  PanelLeft,
  PanelRight,
  Search,
  Settings,
  Sun,
  Workflow,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useWorkspaceStore } from "@/store/workspace-store";

interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette() {
  const open = useWorkspaceStore((s) => s.commandPaletteOpen);
  const setOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const sessions = useWorkspaceStore((s) => s.sessions);
  const preferences = useWorkspaceStore((s) => s.preferences);
  const createSession = useWorkspaceStore((s) => s.createSession);
  const selectSession = useWorkspaceStore((s) => s.selectSession);
  const toggleLeftSidebar = useWorkspaceStore((s) => s.toggleLeftSidebar);
  const toggleRightPanel = useWorkspaceStore((s) => s.toggleRightPanel);
  const setActiveInspectorTab = useWorkspaceStore((s) => s.setActiveInspectorTab);
  const setRightPanelOpen = useWorkspaceStore((s) => s.setRightPanelOpen);
  const setSettingsModalOpen = useWorkspaceStore((s) => s.setSettingsModalOpen);
  const updatePreferences = useWorkspaceStore((s) => s.updatePreferences);

  const [query, setQuery] = React.useState("");
  const [selectedIndex, setSelectedIndex] = React.useState(0);

  const commands = React.useMemo<PaletteCommand[]>(() => {
    const base: PaletteCommand[] = [
      {
        id: "new-session",
        label: "Create New RAG Session",
        group: "Actions",
        icon: <MessageSquarePlus className="h-4 w-4 text-primary" />,
        run: () => createSession(),
      },
      {
        id: "toggle-left",
        label: "Toggle Sessions Sidebar",
        group: "Layout",
        shortcut: "Ctrl+B",
        icon: <PanelLeft className="h-4 w-4" />,
        run: () => toggleLeftSidebar(),
      },
      {
        id: "toggle-right",
        label: "Toggle Context & Execution Inspector",
        group: "Layout",
        shortcut: "Ctrl+I",
        icon: <PanelRight className="h-4 w-4" />,
        run: () => toggleRightPanel(),
      },
      {
        id: "tab-rag",
        label: "Focus RAG Context & Citations Tab",
        group: "Inspector",
        icon: <Bot className="h-4 w-4 text-sky-500" />,
        run: () => {
          setRightPanelOpen(true);
          setActiveInspectorTab("rag");
        },
      },
      {
        id: "tab-exec",
        label: "Focus Agent Execution Graph Tab",
        group: "Inspector",
        icon: <Workflow className="h-4 w-4 text-emerald-500" />,
        run: () => {
          setRightPanelOpen(true);
          setActiveInspectorTab("execution");
        },
      },
      {
        id: "toggle-theme",
        label: `Switch to ${preferences.theme === "dark" ? "Light" : "Dark"} Theme`,
        group: "Preferences",
        icon:
          preferences.theme === "dark" ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4" />
          ),
        run: () =>
          updatePreferences({
            theme: preferences.theme === "dark" ? "light" : "dark",
          }),
      },
      {
        id: "open-settings",
        label: "Open Workspace Settings",
        group: "Preferences",
        icon: <Settings className="h-4 w-4" />,
        run: () => setSettingsModalOpen(true),
      },
    ];

    const sessionCmds: PaletteCommand[] = sessions.map((s) => ({
      id: `session-${s.id}`,
      label: `Switch to: ${s.title}`,
      group: "Sessions",
      icon: <MessageSquarePlus className="h-4 w-4 opacity-70" />,
      run: () => selectSession(s.id),
    }));

    return [...base, ...sessionCmds];
  }, [
    createSession,
    preferences.theme,
    selectSession,
    sessions,
    setActiveInspectorTab,
    setRightPanelOpen,
    setSettingsModalOpen,
    toggleLeftSidebar,
    toggleRightPanel,
    updatePreferences,
  ]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    );
  }, [commands, query]);

  React.useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  const executeItem = (cmd: PaletteCommand | undefined) => {
    if (!cmd) return;
    cmd.run();
    setOpen(false);
    setQuery("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      executeItem(filtered[selectedIndex]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-lg">
        <DialogTitle className="sr-only">Workspace Command Palette</DialogTitle>
        <div className="flex items-center border-b border-border px-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command or jump to session…"
            aria-label="Command palette search"
            className="h-11 w-full bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-72 overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No matching commands found.
            </div>
          ) : (
            filtered.map((cmd, idx) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => executeItem(cmd)}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors",
                  idx === selectedIndex
                    ? "bg-primary/15 text-foreground"
                    : "text-muted-foreground hover:bg-accent"
                )}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {cmd.icon}
                  <span className="truncate font-medium text-foreground">{cmd.label}</span>
                </span>
                <span className="ml-2 shrink-0 font-mono text-[10px] text-muted-foreground">
                  {cmd.shortcut ?? cmd.group}
                </span>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
