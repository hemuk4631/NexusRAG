"use client";

import * as React from "react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { LeftSidebar } from "@/components/sidebar/left-sidebar";
import { ChatPanel } from "@/components/chat/chat-panel";
import { RightInspector } from "@/components/inspector/right-inspector";
import { CommandPalette } from "@/components/modals/command-palette";
import { SettingsModal } from "@/components/modals/settings-modal";
import { useWorkspaceStore } from "@/store/workspace-store";

export function WorkspaceShell() {
  const sessions = useWorkspaceStore((s) => s.sessions);
  const activeSessionId = useWorkspaceStore((s) => s.activeSessionId);
  const leftSidebarOpen = useWorkspaceStore((s) => s.leftSidebarOpen);
  const rightPanelOpen = useWorkspaceStore((s) => s.rightPanelOpen);
  const commandPaletteOpen = useWorkspaceStore((s) => s.commandPaletteOpen);
  const settingsModalOpen = useWorkspaceStore((s) => s.settingsModalOpen);

  const setCommandPaletteOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const setSettingsModalOpen = useWorkspaceStore((s) => s.setSettingsModalOpen);
  const setRightPanelOpen = useWorkspaceStore((s) => s.setRightPanelOpen);
  const setLeftSidebarOpen = useWorkspaceStore((s) => s.setLeftSidebarOpen);
  const toggleLeftSidebar = useWorkspaceStore((s) => s.toggleLeftSidebar);
  const toggleRightPanel = useWorkspaceStore((s) => s.toggleRightPanel);

  const [isTabletUp, setIsTabletUp] = React.useState(true);
  const [isDesktopUp, setIsDesktopUp] = React.useState(true);

  React.useEffect(() => {
    const mdQuery = window.matchMedia("(min-width: 768px)");
    const lgQuery = window.matchMedia("(min-width: 1024px)");

    const update = () => {
      setIsTabletUp(mdQuery.matches);
      setIsDesktopUp(lgQuery.matches);
    };
    update();

    // Prevent full-screen drawer overlays from blocking the chat on initial narrow-window load
    if (!lgQuery.matches) {
      setRightPanelOpen(false);
    }
    if (!mdQuery.matches) {
      setLeftSidebarOpen(false);
    }

    mdQuery.addEventListener("change", update);
    lgQuery.addEventListener("change", update);
    return () => {
      mdQuery.removeEventListener("change", update);
      lgQuery.removeEventListener("change", update);
    };
  }, [setLeftSidebarOpen, setRightPanelOpen]);

  // Global Accessible Keyboard Shortcuts: Cmd/Ctrl+K, Ctrl+B, Ctrl+I, Esc
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
        return;
      }
      if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleLeftSidebar();
        return;
      }
      if (mod && e.key.toLowerCase() === "i") {
        e.preventDefault();
        toggleRightPanel();
        return;
      }
      if (e.key === "Escape") {
        if (commandPaletteOpen) {
          setCommandPaletteOpen(false);
        } else if (settingsModalOpen) {
          setSettingsModalOpen(false);
        } else if (rightPanelOpen) {
          setRightPanelOpen(false);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    commandPaletteOpen,
    rightPanelOpen,
    settingsModalOpen,
    setCommandPaletteOpen,
    setRightPanelOpen,
    setSettingsModalOpen,
    toggleLeftSidebar,
    toggleRightPanel,
  ]);

  const activeSession = React.useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId]
  );

  if (!activeSession) return null;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-background text-foreground">
      <PanelGroup direction="horizontal" autoSaveId="nexus-rag-workspace-panels">
        {isTabletUp && leftSidebarOpen ? (
          <>
            <Panel id="left-sidebar" order={1} defaultSize={21} minSize={15} maxSize={32}>
              <LeftSidebar />
            </Panel>
            <PanelResizeHandle
              aria-label="Resize sessions sidebar"
              className="w-1 bg-border/60 transition-colors hover:bg-primary/60 focus-visible:bg-primary focus-visible:outline-none"
            />
          </>
        ) : null}

        <Panel id="center-chat" order={2} defaultSize={49} minSize={30}>
          <ChatPanel key={activeSession.id} session={activeSession} />
        </Panel>

        {isDesktopUp && rightPanelOpen ? (
          <>
            <PanelResizeHandle
              aria-label="Resize context and execution inspector"
              className="w-1 bg-border/60 transition-colors hover:bg-primary/60 focus-visible:bg-primary focus-visible:outline-none"
            />
            <Panel id="right-inspector" order={3} defaultSize={30} minSize={22} maxSize={45}>
              <RightInspector />
            </Panel>
          </>
        ) : null}
      </PanelGroup>

      {/* Responsive Drawer Fallbacks for Narrow Viewports */}
      {!isTabletUp && leftSidebarOpen ? (
        <div className="fixed inset-0 z-40 flex bg-black/50 backdrop-blur-sm">
          <div className="h-full w-72 bg-card shadow-2xl">
            <LeftSidebar />
          </div>
          <button
            type="button"
            aria-label="Close sidebar overlay"
            onClick={() => setLeftSidebarOpen(false)}
            className="flex-1"
          />
        </div>
      ) : null}

      {!isDesktopUp && rightPanelOpen ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/50 backdrop-blur-sm">
          <button
            type="button"
            aria-label="Close inspector overlay"
            onClick={() => setRightPanelOpen(false)}
            className="flex-1"
          />
          <div className="h-full w-full max-w-md bg-card shadow-2xl">
            <RightInspector />
          </div>
        </div>
      ) : null}

      <CommandPalette />
      <SettingsModal />
    </main>
  );
}
