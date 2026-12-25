"use client";

import * as React from "react";
import { PlugZap, Server, Sliders, WifiOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { DEFAULT_PREFERENCES } from "@/lib/constants";
import { API_CONFIG, API_ENDPOINTS } from "@/services/api-client";
import { useWorkspaceStore } from "@/store/workspace-store";

export function SettingsModal() {
  const open = useWorkspaceStore((s) => s.settingsModalOpen);
  const setOpen = useWorkspaceStore((s) => s.setSettingsModalOpen);
  const preferences = useWorkspaceStore((s) => s.preferences);
  const updatePreferences = useWorkspaceStore((s) => s.updatePreferences);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-primary" />
            <span>Workspace & Integration Settings</span>
          </DialogTitle>
          <DialogDescription>
            Configure frontend streaming behavior, retrieval parameters, and inspect the
            backend API integration contract.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Backend Integration Status Card (No Client-Side API Keys) */}
          <div className="rounded-xl border border-border bg-muted/35 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <Server className="h-4 w-4 text-primary" />
                <span>Backend API Connection</span>
              </div>
              <Badge variant={API_CONFIG.useMockApi ? "warning" : "success"}>
                {API_CONFIG.useMockApi ? "Mock API Mode" : "Live Backend Connected"}
              </Badge>
            </div>

            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              This project is architected as a frontend-first showcase. No LLM API keys are
              collected or stored in the browser — when a real backend is connected,
              authentication and provider secrets remain strictly server-side.
            </p>

            <div className="mt-2.5 space-y-1.5 rounded-lg border border-border/80 bg-background/80 p-2.5 font-mono text-[10px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Chat Stream</span>
                <span className="truncate text-foreground">{API_ENDPOINTS.chatStream}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Corpus API</span>
                <span className="truncate text-foreground">
                  {API_CONFIG.useMockApi ? "Mock Fixture (GET /v1/corpus)" : API_ENDPOINTS.corpusCatalog}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Persistence</span>
                <span className="truncate text-foreground">
                  {API_CONFIG.useMockApi ? "IndexedDB / LocalStorage" : API_ENDPOINTS.sessions}
                </span>
              </div>
            </div>

            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <PlugZap className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                Configure <code className="font-mono text-foreground">NEXT_PUBLIC_API_BASE_URL</code>{" "}
                &amp; see <code className="font-mono text-foreground">docs/BACKEND_INTEGRATION.md</code>{" "}
                to plug in FastAPI, Node, or LangGraph.
              </span>
            </div>
          </div>

          {/* System Prompt */}
          <div className="space-y-1.5">
            <label
              htmlFor="settings-system-prompt"
              className="text-xs font-semibold text-foreground"
            >
              System Prompt (sent to backend payload)
            </label>
            <textarea
              id="settings-system-prompt"
              rows={3}
              value={preferences.systemPrompt}
              onChange={(e) => updatePreferences({ systemPrompt: e.target.value })}
              className="w-full rounded-md border border-input bg-background p-2.5 text-xs leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {/* Temperature Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">Sampling Temperature</span>
              <span className="rounded bg-muted px-2 py-0.5 font-mono text-foreground">
                {preferences.temperature.toFixed(2)}
              </span>
            </div>
            <Slider
              aria-label="Sampling temperature"
              min={0}
              max={1}
              step={0.05}
              value={[preferences.temperature]}
              onValueChange={(vals) => updatePreferences({ temperature: vals[0] ?? 0.3 })}
            />
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>0.0 (Deterministic)</span>
              <span>1.0 (Creative)</span>
            </div>
          </div>

          {/* Top-K Chunks Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">Top-K Vector Chunks</span>
              <span className="rounded bg-muted px-2 py-0.5 font-mono text-foreground">
                {preferences.topKChunks} chunks
              </span>
            </div>
            <Slider
              aria-label="Top K retrieved vector chunks"
              min={2}
              max={6}
              step={1}
              value={[preferences.topKChunks]}
              onValueChange={(vals) => updatePreferences({ topKChunks: vals[0] ?? 4 })}
            />
          </div>

          {/* Toggles */}
          <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-foreground">Dark Mode</div>
                <div className="text-[11px] text-muted-foreground">
                  WCAG 2.2 AA calibrated high-contrast palettes
                </div>
              </div>
              <Switch
                aria-label="Toggle dark mode"
                checked={preferences.theme === "dark"}
                onCheckedChange={(checked) =>
                  updatePreferences({ theme: checked ? "dark" : "light" })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <WifiOff className="h-3.5 w-3.5 text-amber-500" />
                  <span>Simulate Mid-Stream Network Drop</span>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Tests partial stream preservation and inline retry recovery
                </div>
              </div>
              <Switch
                aria-label="Simulate mid-stream network drop"
                checked={preferences.simulateNetworkDrop}
                onCheckedChange={(checked) =>
                  updatePreferences({ simulateNetworkDrop: checked })
                }
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => updatePreferences(DEFAULT_PREFERENCES)}
            >
              Reset Defaults
            </Button>
            <Button size="sm" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
