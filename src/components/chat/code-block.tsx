"use client";

import * as React from "react";
import Prism from "prismjs";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-python";
import "prismjs/components/prism-json";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-sql";
import { Check, Copy, Play, Terminal, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { executeRemoteCode } from "@/services/sandbox.service";

interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  className?: string;
}

function normalizeLanguage(lang?: string): string {
  const clean = (lang ?? "text").toLowerCase().trim();
  if (clean === "ts" || clean === "tsx") return "typescript";
  if (clean === "js" || clean === "jsx") return "javascript";
  if (clean === "py") return "python";
  if (clean === "sh" || clean === "shell" || clean === "zsh") return "bash";
  return clean || "text";
}

/**
 * Lightweight client-side strip for simple TypeScript annotations so demo snippets execute cleanly.
 */
function transpileSimpleTsToJs(tsCode: string): string {
  return tsCode
    .replace(/interface\s+\w+\s*\{[\s\S]*?\}\s*/g, "")
    .replace(/type\s+\w+\s*=\s*[^;]+;\s*/g, "")
    .replace(/:\s*Array<[^>]+>/g, "")
    .replace(/:\s*[A-Za-z_][\w<>\[\]|\s]*(?=[=,)\{])/g, "")
    .replace(/\sas\s+[A-Za-z_][\w<>\[\]]*/g, "");
}

function executeJavaScriptSandbox(rawCode: string, isTs: boolean): {
  output: string;
  error: string | null;
  durationMs: number;
} {
  const started = performance.now();
  const logs: string[] = [];
  const fakeConsole = {
    log: (...args: unknown[]) => {
      logs.push(
        args
          .map((a) => (typeof a === "object" && a !== null ? JSON.stringify(a, null, 2) : String(a)))
          .join(" ")
      );
    },
    table: (data: unknown) => {
      if (Array.isArray(data)) {
        logs.push(
          data
            .map((row, idx) => `[${idx}] ${JSON.stringify(row)}`)
            .join("\n")
        );
      } else {
        logs.push(JSON.stringify(data, null, 2));
      }
    },
    warn: (...args: unknown[]) => logs.push(`[warn] ${args.map(String).join(" ")}`),
    error: (...args: unknown[]) => logs.push(`[error] ${args.map(String).join(" ")}`),
  };

  try {
    const jsCode = isTs ? transpileSimpleTsToJs(rawCode) : rawCode;
    const runner = new Function("console", `"use strict";\n${jsCode}`);
    const returnVal = runner(fakeConsole) as unknown;
    if (returnVal !== undefined && logs.length === 0) {
      logs.push(typeof returnVal === "object" ? JSON.stringify(returnVal, null, 2) : String(returnVal));
    }
    return {
      output: logs.length > 0 ? logs.join("\n") : "(Executed cleanly with no stdout output)",
      error: null,
      durationMs: Math.max(1, Math.round(performance.now() - started)),
    };
  } catch (err) {
    return {
      output: logs.join("\n"),
      error: err instanceof Error ? err.message : "Sandbox execution error",
      durationMs: Math.max(1, Math.round(performance.now() - started)),
    };
  }
}

export const CodeBlock = React.memo(function CodeBlock({
  code,
  language,
  filename,
  className,
}: CodeBlockProps) {
  const [copied, setCopied] = React.useState(false);
  const [running, setRunning] = React.useState(false);
  const [execOutput, setExecOutput] = React.useState<{
    stdout: string;
    stderr: string | null;
    durationMs: number;
  } | null>(null);

  const normalizedLang = normalizeLanguage(language);
  const isExecutable =
    normalizedLang === "javascript" ||
    normalizedLang === "typescript" ||
    normalizedLang === "python";

  const trimmedCode = React.useMemo(() => code.replace(/\n$/, ""), [code]);
  const lines = React.useMemo(() => trimmedCode.split("\n"), [trimmedCode]);

  const highlightedLines = React.useMemo(() => {
    const grammar = Prism.languages[normalizedLang];
    if (!grammar) {
      return null;
    }
    return lines.map((line) => Prism.highlight(line, grammar, normalizedLang));
  }, [lines, normalizedLang]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trimmedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleRun = async () => {
    if (!isExecutable || running) return;
    setRunning(true);
    try {
      if (normalizedLang === "python") {
        // TODO(backend): `executeRemoteCode` hits `POST /v1/sandbox/execute` when
        // `NEXT_PUBLIC_USE_MOCK_API=false`, returning simulated output in mock mode.
        const res = await executeRemoteCode({
          language: "python",
          code: trimmedCode,
          timeoutMs: 5000,
        });
        setExecOutput({
          stdout: res.stdout,
          stderr: res.stderr || null,
          durationMs: res.executionMs,
        });
      } else {
        const res = executeJavaScriptSandbox(trimmedCode, normalizedLang === "typescript");
        setExecOutput({
          stdout: res.output,
          stderr: res.error,
          durationMs: res.durationMs,
        });
      }
    } finally {
      setRunning(false);
    }
  };

  return (
    <div
      className={cn(
        "my-3 overflow-hidden rounded-lg border border-border bg-muted/40 text-xs shadow-sm",
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-border bg-muted/70 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-primary">
            {normalizedLang}
          </span>
          {filename ? (
            <span className="font-mono text-[11px] text-muted-foreground">{filename}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          {isExecutable ? (
            <Button
              variant="ghost"
              size="xs"
              onClick={handleRun}
              disabled={running}
              aria-label={`Run ${normalizedLang} snippet`}
              className="h-6 gap-1 px-2 text-[11px] text-emerald-700 hover:bg-emerald-500/15 hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
            >
              {running ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Play className="h-3 w-3 fill-current" />
              )}
              <span>Run</span>
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="xs"
            onClick={handleCopy}
            aria-label="Copy code to clipboard"
            className="h-6 gap-1 px-2 text-[11px]"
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
        </div>
      </div>

      <div className="overflow-x-auto bg-card/60 p-3 font-mono text-[12px] leading-relaxed">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="hover:bg-accent/30">
                <td
                  aria-hidden="true"
                  className="w-8 select-none pr-3 text-right text-[11px] text-muted-foreground/60"
                >
                  {idx + 1}
                </td>
                <td className="prism-code whitespace-pre">
                  {highlightedLines ? (
                    <span
                      dangerouslySetInnerHTML={{
                        __html: highlightedLines[idx] || "&nbsp;",
                      }}
                    />
                  ) : (
                    <span>{line || " "}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {execOutput ? (
        <div
          role="region"
          aria-label="Code execution output"
          className="border-t border-border bg-background/90 px-3 py-2.5 font-mono text-[11px]"
        >
          <div className="mb-1.5 flex items-center justify-between text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Terminal className="h-3.5 w-3.5 text-emerald-500" />
              <span className="font-semibold text-foreground">Sandbox Console</span>
              <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px]">
                {execOutput.durationMs}ms
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExecOutput(null)}
              aria-label="Clear console output"
              className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
          {execOutput.stdout ? (
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap text-emerald-700 dark:text-emerald-300">
              {execOutput.stdout}
            </pre>
          ) : null}
          {execOutput.stderr ? (
            <pre className="mt-1 whitespace-pre-wrap text-destructive dark:text-red-300">
              {execOutput.stderr}
            </pre>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});
