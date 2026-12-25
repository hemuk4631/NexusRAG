import { API_CONFIG, API_ENDPOINTS, apiFetchJson } from "@/services/api-client";
import type {
  CodeExecutionRequestDTO,
  CodeExecutionResponseDTO,
} from "@/types/workspace";

/**
 * Executes non-JavaScript snippets (e.g., Python, SQL) via a backend sandbox.
 *
 * Note on architecture:
 * - JavaScript/TypeScript snippets execute client-side inside `CodeBlock`
 *   using a lightweight local runner.
 * - Python cannot safely execute on a standard frontend server without a
 *   dedicated container/microVM runtime (e.g., E2B, Modal, Firecracker, or
 *   client-side Pyodide WASM).
 *
 * TODO(backend): Implement `POST /v1/sandbox/execute` accepting
 * `CodeExecutionRequestDTO` and returning `CodeExecutionResponseDTO` with
 * strict CPU/memory/timeout limits and network isolation.
 */
export async function executeRemoteCode(
  payload: CodeExecutionRequestDTO
): Promise<CodeExecutionResponseDTO> {
  if (!API_CONFIG.useMockApi) {
    return apiFetchJson<CodeExecutionResponseDTO>(API_ENDPOINTS.sandboxExecute, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  const started = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 260));

  const lines: string[] = [];
  if (
    payload.code.includes("recall") ||
    payload.code.includes("MRR") ||
    payload.code.includes("chunk")
  ) {
    lines.push("[Mock Sandbox] Simulated Python output (no backend runtime connected):");
    lines.push("Window=256, Overlap=32  -> Recall@5: 0.841 | MRR@10: 0.782 | Avg Context: 1,180 tok");
    lines.push("Window=512, Overlap=64  -> Recall@5: 0.934 | MRR@10: 0.861 | Avg Context: 2,048 tok [OPTIMAL]");
    lines.push("Window=1024, Overlap=96 -> Recall@5: 0.939 | MRR@10: 0.844 | Avg Context: 3,910 tok");
  } else {
    const printMatches = [...payload.code.matchAll(/print\((["'`])([\s\S]*?)\1\)/g)];
    if (printMatches.length > 0) {
      lines.push("[Mock Sandbox] Simulated stdout:");
      for (const match of printMatches) {
        if (match[2]) lines.push(match[2]);
      }
    } else {
      lines.push("[Mock Sandbox] Connect POST /v1/sandbox/execute to run real Python code.");
      lines.push(`Received ${payload.code.split("\n").length} line(s) of ${payload.language}.`);
    }
  }

  return {
    stdout: lines.join("\n"),
    stderr: "",
    executionMs: Math.max(12, Math.round(performance.now() - started)),
    exitCode: 0,
    isSimulated: true,
  };
}
