"use client";

import * as React from "react";
import {
  FileText,
  Image as ImageIcon,
  Paperclip,
  Send,
  Slash,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PROMPT_TEMPLATES, SLASH_COMMANDS } from "@/lib/constants";
import { cn, formatBytes } from "@/lib/utils";
import type { AttachmentItem } from "@/types/workspace";

interface ChatInputProps {
  input: string;
  onInputChange: (value: string) => void;
  onSubmit: (attachments: AttachmentItem[]) => void;
  onClearCommand: () => void;
  isStreaming: boolean;
  onStop: () => void;
}

/**
 * Extracts lightweight client-side previews from uploaded files for mock RAG demo mode.
 *
 * TODO(backend): For production, upload binaries via `requestDocumentIngestion(file)`
 * in `src/services/corpus.service.ts` (presigned S3/GCS URL -> async OCR/PDF parsing ->
 * chunking -> embedding -> vector DB upsert), then send only the returned `documentIds[]`
 * in the chat request payload instead of raw extracted text.
 */
async function readFileAsAttachment(file: File): Promise<AttachmentItem> {
  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const isImage = file.type.startsWith("image/");
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const isMd = file.name.toLowerCase().endsWith(".md") || file.type === "text/markdown";

  if (isImage) {
    const previewUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });
    return {
      id,
      name: file.name,
      mimeType: file.type || "image/png",
      sizeBytes: file.size,
      kind: "image",
      previewUrl,
      extractedText: `Attached image asset: ${file.name} (${formatBytes(file.size)}).`,
    };
  }

  let extractedText = "";
  try {
    const raw = await file.text();
    // For binary PDFs without a native PDF.js worker, extract readable ASCII segments cleanly
    extractedText = isPdf
      ? raw.replace(/[^\x20-\x7E\n]/g, " ").replace(/\s+/g, " ").trim().slice(0, 1200) ||
        `Uploaded PDF document: ${file.name} (${formatBytes(file.size)})`
      : raw.slice(0, 1500);
  } catch {
    extractedText = `Uploaded document: ${file.name}`;
  }

  return {
    id,
    name: file.name,
    mimeType: file.type || (isPdf ? "application/pdf" : "text/plain"),
    sizeBytes: file.size,
    kind: isPdf ? "pdf" : isMd ? "markdown" : "text",
    extractedText,
  };
}

export function ChatInput({
  input,
  onInputChange,
  onSubmit,
  onClearCommand,
  isStreaming,
  onStop,
}: ChatInputProps) {
  const [attachments, setAttachments] = React.useState<AttachmentItem[]>([]);
  const [slashIndex, setSlashIndex] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  const showSlashMenu = React.useMemo(() => {
    return input.startsWith("/") && !input.includes(" ");
  }, [input]);

  const filteredSlashCommands = React.useMemo(() => {
    if (!showSlashMenu) return [];
    const q = input.toLowerCase();
    return SLASH_COMMANDS.filter((c) => c.command.startsWith(q));
  }, [input, showSlashMenu]);

  React.useEffect(() => {
    setSlashIndex(0);
  }, [input]);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const processed = await Promise.all(Array.from(files).slice(0, 4).map(readFileAsAttachment));
    setAttachments((prev) => [...prev, ...processed].slice(0, 4));
  };

  const applySlashCommand = (command: string) => {
    if (command === "/clear") {
      onInputChange("");
      onClearCommand();
      return;
    }
    onInputChange(`${command} `);
    textareaRef.current?.focus();
  };

  const triggerSubmit = () => {
    if (isStreaming) return;
    const trimmed = input.trim();
    if (trimmed === "/clear") {
      onInputChange("");
      setAttachments([]);
      onClearCommand();
      return;
    }
    if (!trimmed && attachments.length === 0) return;
    onSubmit(attachments);
    setAttachments([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showSlashMenu && filteredSlashCommands.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSlashIndex((i) => Math.min(filteredSlashCommands.length - 1, i + 1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSlashIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey)) {
        e.preventDefault();
        const cmd = filteredSlashCommands[slashIndex];
        if (cmd) applySlashCommand(cmd.command);
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      triggerSubmit();
    }
  };

  return (
    <div className="border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFilesSelected(e.dataTransfer.files);
        }}
        className={cn(
          "relative mx-auto max-w-4xl rounded-xl border bg-card shadow-sm transition-colors",
          isDragging ? "border-primary ring-2 ring-primary/30" : "border-border"
        )}
      >
        {/* Slash Command Autocomplete Popover */}
        {showSlashMenu && filteredSlashCommands.length > 0 ? (
          <div
            role="listbox"
            aria-label="Slash commands"
            className="absolute bottom-full left-0 right-0 z-30 mb-2 overflow-hidden rounded-xl border border-border bg-popover p-1.5 shadow-xl"
          >
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Slash Commands
            </div>
            {filteredSlashCommands.map((cmd, idx) => (
              <button
                key={cmd.command}
                type="button"
                role="option"
                aria-selected={idx === slashIndex}
                onClick={() => applySlashCommand(cmd.command)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                  idx === slashIndex ? "bg-primary/15 text-foreground" : "hover:bg-accent"
                )}
              >
                <div className="flex items-center gap-2">
                  <code className="rounded bg-primary/15 px-1.5 py-0.5 font-mono font-semibold text-primary">
                    {cmd.command}
                  </code>
                  <span className="font-medium text-foreground">{cmd.label}</span>
                </div>
                <span className="hidden text-[11px] text-muted-foreground sm:inline">
                  {cmd.description}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        {/* Attached Files Strip */}
        {attachments.length > 0 ? (
          <div className="flex flex-wrap gap-2 border-b border-border/70 px-3 py-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs"
              >
                {att.kind === "image" ? (
                  <ImageIcon className="h-3.5 w-3.5 text-sky-500" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-rose-500" />
                )}
                <span className="max-w-[140px] truncate font-medium text-foreground">
                  {att.name}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {formatBytes(att.sizeBytes)}
                </span>
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                  aria-label={`Remove ${att.name}`}
                  className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          placeholder="Ask about your indexed docs, attach a PDF/image, or type / for commands (/rag, /tool, /clear)…"
          aria-label="Chat message prompt"
          className="max-h-44 min-h-[60px] w-full resize-none bg-transparent px-3.5 pt-3 pb-1 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          <div className="flex items-center gap-1">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.md,.txt,image/*"
              className="hidden"
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = "";
              }}
            />
            <Button
              variant="ghost"
              size="xs"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach PDF, Markdown, or Image"
              className="gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <Paperclip className="h-3.5 w-3.5" />
              <span>Attach PDF/Image</span>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="xs"
                  aria-label="Insert prompt template"
                  className="gap-1.5 text-muted-foreground hover:text-foreground"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span>Templates</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-80">
                {PROMPT_TEMPLATES.map((tpl) => (
                  <DropdownMenuItem
                    key={tpl.id}
                    onClick={() => {
                      onInputChange(tpl.prompt);
                      textareaRef.current?.focus();
                    }}
                    className="flex flex-col items-start gap-0.5 py-2"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="font-semibold text-foreground">{tpl.title}</span>
                      <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                        {tpl.category}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">{tpl.description}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                onInputChange("/");
                textareaRef.current?.focus();
              }}
              aria-label="Show slash commands"
              className="hidden gap-1 text-muted-foreground hover:text-foreground sm:inline-flex"
            >
              <Slash className="h-3 w-3" />
              <span>Commands</span>
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden font-mono text-[10px] text-muted-foreground md:inline">
              Enter to send • Shift+Enter newline
            </span>
            {isStreaming ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={onStop}
                aria-label="Stop streaming response"
                className="gap-1.5"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop</span>
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={triggerSubmit}
                disabled={!input.trim() && attachments.length === 0}
                aria-label="Send message"
                className="gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
