"use client";

import * as React from "react";
import type { UIMessage } from "@ai-sdk/ui-utils";
import {
  Bot,
  BookMarked,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  User,
  Workflow,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownRenderer } from "@/components/chat/markdown-renderer";
import { GenerativeUiRenderer } from "@/components/generative-ui/generative-ui-renderer";
import { cn, extractTextFromMessage, formatBytes } from "@/lib/utils";
import type { AttachmentItem, RagChunk, ToolExecutionStep } from "@/types/workspace";

interface MessageItemProps {
  message: UIMessage;
  isStreamingLast: boolean;
  ragChunks: RagChunk[];
  toolSteps: ToolExecutionStep[];
  attachments: AttachmentItem[];
  onCitationClick: (citationIndex: number, messageId: string) => void;
  onInspectMessage: (messageId: string, tab: "rag" | "execution") => void;
}

export const MessageItem = React.memo(function MessageItem({
  message,
  isStreamingLast,
  ragChunks,
  toolSteps,
  attachments,
  onCitationClick,
  onInspectMessage,
}: MessageItemProps) {
  const [copied, setCopied] = React.useState(false);
  const isUser = message.role === "user";
  const textContent = extractTextFromMessage(message);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(textContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard errors
    }
  };

  const toolInvocations = React.useMemo(() => {
    if (!Array.isArray(message.parts)) return [];
    return message.parts.filter(
      (part): part is Extract<typeof part, { type: "tool-invocation" }> =>
        part.type === "tool-invocation"
    );
  }, [message.parts]);

  return (
    <article
      aria-label={`${isUser ? "User" : "Assistant"} message`}
      className={cn(
        "mx-auto flex w-full max-w-4xl gap-3 px-4 py-4",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser ? (
        <div
          aria-hidden="true"
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/15 text-primary"
        >
          <Bot className="h-4 w-4" />
        </div>
      ) : null}

      <div
        className={cn(
          "min-w-0 max-w-[88%] rounded-2xl px-4 py-3 shadow-sm",
          isUser
            ? "bg-primary text-primary-foreground"
            : "w-full border border-border bg-card text-card-foreground"
        )}
      >
        {/* User Attachments */}
        {attachments.length > 0 ? (
          <div className="mb-2 flex flex-wrap gap-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs",
                  isUser
                    ? "border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground"
                    : "border-border bg-muted/40 text-foreground"
                )}
              >
                {att.kind === "image" ? (
                  <ImageIcon className="h-3.5 w-3.5" />
                ) : (
                  <FileText className="h-3.5 w-3.5" />
                )}
                <span className="max-w-[160px] truncate font-medium">{att.name}</span>
                <span className="font-mono text-[10px] opacity-80">
                  {formatBytes(att.sizeBytes)}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        {isUser ? (
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{textContent}</p>
        ) : (
          <div className="space-y-3">
            {/* Streaming Markdown Text */}
            {textContent ? (
              <MarkdownRenderer
                content={textContent}
                onCitationClick={(idx) => onCitationClick(idx, message.id)}
              />
            ) : isStreamingLast ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-block h-2 w-2 animate-ping rounded-full bg-primary" />
                <span>Synthesizing agentic RAG response…</span>
              </div>
            ) : null}

            {/* Mid-stream Generative UI Tool Widgets */}
            {toolInvocations.map((part) => (
              <GenerativeUiRenderer
                key={part.toolInvocation.toolCallId}
                toolInvocation={part.toolInvocation}
              />
            ))}

            {/* Assistant Footer Telemetry & Inspector Links */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {ragChunks.length > 0 ? (
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => onInspectMessage(message.id, "rag")}
                    className="gap-1.5 text-[11px]"
                  >
                    <BookMarked className="h-3 w-3 text-primary" />
                    <span>{ragChunks.length} Citations</span>
                  </Button>
                ) : null}
                {toolSteps.length > 0 ? (
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => onInspectMessage(message.id, "execution")}
                    className="gap-1.5 text-[11px]"
                  >
                    <Workflow className="h-3 w-3 text-emerald-500" />
                    <span>{toolSteps.length} Tool Steps</span>
                  </Button>
                ) : null}
                {isStreamingLast ? (
                  <Badge variant="info" className="animate-pulse">
                    Streaming SSE
                  </Badge>
                ) : null}
              </div>

              {textContent ? (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={handleCopy}
                  aria-label="Copy response markdown"
                  className="gap-1 text-[11px] text-muted-foreground"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {isUser ? (
        <div
          aria-hidden="true"
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-secondary-foreground"
        >
          <User className="h-4 w-4" />
        </div>
      ) : null}
    </article>
  );
});
