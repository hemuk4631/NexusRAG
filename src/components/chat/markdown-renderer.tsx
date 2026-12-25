"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/components/chat/code-block";

interface MarkdownRendererProps {
  content: string;
  onCitationClick?: (citationIndex: number) => void;
}

function renderWithCitations(
  text: string,
  onCitationClick?: (citationIndex: number) => void
): React.ReactNode {
  const parts = text.split(/(\[\d+\])/g);
  if (parts.length === 1) return text;

  return parts.map((part, idx) => {
    const match = /^\[(\d+)\]$/.exec(part);
    if (!match) {
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    }
    const num = Number(match[1]);
    return (
      <button
        key={idx}
        type="button"
        onClick={() => onCitationClick?.(num)}
        title={`Inspect retrieved source chunk [${num}]`}
        aria-label={`Jump to citation ${num} in RAG Context Panel`}
        className="mx-0.5 inline-flex h-4 min-w-[1.25rem] -translate-y-0.5 items-center justify-center rounded border border-primary/40 bg-primary/15 px-1 font-mono text-[10px] font-bold text-primary transition hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {num}
      </button>
    );
  });
}

function processChildrenForCitations(
  children: React.ReactNode,
  onCitationClick?: (citationIndex: number) => void
): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (typeof child === "string") {
      return renderWithCitations(child, onCitationClick);
    }
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.props.children) {
      return React.cloneElement(child, {
        children: processChildrenForCitations(child.props.children, onCitationClick),
      });
    }
    return child;
  });
}

export const MarkdownRenderer = React.memo(function MarkdownRenderer({
  content,
  onCitationClick,
}: MarkdownRendererProps) {
  return (
    <div className="prose-sm max-w-none space-y-2.5 text-sm leading-relaxed text-foreground">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-4 text-lg font-bold tracking-tight text-foreground">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-3 text-base font-semibold tracking-tight text-foreground">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-2.5 text-sm font-semibold text-foreground">{children}</h3>
          ),
          p: ({ children }) => (
            <p className="leading-relaxed text-foreground/95">
              {processChildrenForCitations(children, onCitationClick)}
            </p>
          ),
          ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
          li: ({ children }) => (
            <li className="leading-relaxed">
              {processChildrenForCitations(children, onCitationClick)}
            </li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">
              {processChildrenForCitations(children, onCitationClick)}
            </strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-primary/50 bg-muted/40 py-1 pl-3 italic text-muted-foreground">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary underline underline-offset-2 hover:text-primary/80"
            >
              {children}
            </a>
          ),
          code: ({ className, children }) => {
            const match = /language-(\w+)/.exec(className ?? "");
            const text = String(children ?? "");
            const isBlock = Boolean(match) || text.includes("\n");
            if (isBlock) {
              return <CodeBlock code={text} language={match?.[1] ?? "text"} />;
            }
            return (
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px] text-primary">
                {children}
              </code>
            );
          },
          pre: ({ children }) => <>{children}</>,
          table: ({ children }) => (
            <div className="my-2 overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-xs">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-border bg-muted/50 px-3 py-1.5 text-left font-semibold">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-border/60 px-3 py-1.5">
              {processChildrenForCitations(children, onCitationClick)}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});
