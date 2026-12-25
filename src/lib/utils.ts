import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { UIMessage } from "@ai-sdk/ui-utils";
import type { RagChunk, ToolExecutionStep, WorkspaceSession } from "@/types/workspace";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatDuration(ms: number | undefined): string {
  if (ms === undefined) return "—";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function estimateTokenCount(text: string): number {
  if (!text.trim()) return 0;
  return Math.max(1, Math.ceil(text.trim().length / 3.8));
}

export function getDateGroupLabel(timestamp: number, now: number = Date.now()): string {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();
  const yesterdayMs = todayMs - 86_400_000;
  const sevenDaysMs = todayMs - 7 * 86_400_000;

  if (timestamp >= todayMs) return "Today";
  if (timestamp >= yesterdayMs) return "Yesterday";
  if (timestamp >= sevenDaysMs) return "Previous 7 Days";
  return "Older";
}

export function extractTextFromMessage(message: UIMessage): string {
  if (typeof message.content === "string" && message.content.length > 0) {
    return message.content;
  }
  if (Array.isArray(message.parts)) {
    return message.parts
      .filter((part): part is Extract<typeof part, { type: "text" }> => part.type === "text")
      .map((part) => part.text)
      .join("\n");
  }
  return "";
}

export function exportSessionAsMarkdown(session: WorkspaceSession): string {
  const lines: string[] = [
    `# ${session.title}`,
    "",
    `- **Session ID:** \`${session.id}\``,
    `- **Model:** \`${session.modelId}\``,
    `- **Updated:** ${new Date(session.updatedAt).toISOString()}`,
    "",
    "---",
    "",
  ];

  for (const msg of session.messages) {
    const roleLabel = msg.role === "user" ? "User" : msg.role === "assistant" ? "Assistant" : "System";
    lines.push(`## ${roleLabel}`);
    lines.push("");
    lines.push(extractTextFromMessage(msg));
    lines.push("");

    const chunks: RagChunk[] = session.ragChunksByMessageId[msg.id] ?? [];
    if (chunks.length > 0) {
      lines.push("### Retrieved Citations");
      for (const chunk of chunks) {
        lines.push(
          `- **[${chunk.citationIndex}] ${chunk.filename}** (p.${chunk.pageNumber}, ${Math.round(
            chunk.similarityScore * 100
          )}% match) — *${chunk.section}*`
        );
      }
      lines.push("");
    }

    const steps: ToolExecutionStep[] = session.toolStepsByMessageId[msg.id] ?? [];
    if (steps.length > 0) {
      lines.push("### Agent Execution Steps");
      for (const step of steps) {
        lines.push(
          `- \`${step.toolName}\` [${step.status}] (${formatDuration(step.durationMs)})`
        );
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}

export function exportSessionAsJson(session: WorkspaceSession): string {
  return JSON.stringify(session, null, 2);
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
