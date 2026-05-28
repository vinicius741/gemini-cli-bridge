import { spawn } from "node:child_process";
import { access } from "node:fs/promises";
import { constants } from "node:fs";

export interface BuildPromptOptions {
  command: "search" | "fetch" | "analyze" | "ask";
  input: string;
  question?: string | null;
  instruction?: string | null;
}

export interface RunAntigravityOptions {
  prompt: string;
  agyBin?: string;
  timeoutMs?: number;
  cwd?: string;
  extraArgs?: string[];
}

export interface AntigravityResult {
  response?: string;
  error?: string;
  stats?: {
    models?: Record<string, unknown>;
    tools?: {
      totalCalls?: number;
      byName?: Record<string, unknown>;
    };
  };
  [key: string]: unknown;
}

export interface NormalizedResult {
  ok: boolean;
  command: string;
  input: string;
  response: string;
  error: string | null;
  metadata: {
    modelNames: string[];
    toolCalls: number;
    toolsUsed: string[];
    prompt: string;
  };
  raw: AntigravityResult;
}

export async function assertReadableFile(path: string): Promise<void> {
  await access(path, constants.R_OK);
}

export function buildPrompt({ command, input, question, instruction }: BuildPromptOptions): string {
  const baseInstruction =
    instruction ||
    "Return a concise, factual answer. Include source links when web results are used.";

  if (command === "search") {
    return [
      baseInstruction,
      "",
      "Use Google web search to answer this query. Prefer recent, authoritative sources and cite the sources used.",
      "",
      `Query: ${input}`,
    ].join("\n");
  }

  if (command === "fetch") {
    return [
      baseInstruction,
      "",
      "Fetch and summarize the following URL. Preserve important facts, dates, and source attribution.",
      "",
      `URL: ${input}`,
    ].join("\n");
  }

  if (command === "analyze") {
    return [
      baseInstruction,
      "",
      "Analyze the attached image file. Describe visible content, extract text if present, and answer the user's question.",
      "",
      `Image file: @${input}`,
      question ? `Question: ${question}` : "Question: What is visible in this image?",
    ].join("\n");
  }

  if (command === "ask") {
    return input;
  }

  throw new Error(`Unsupported command: ${command}`);
}

export function runAntigravity({
  prompt,
  agyBin = process.env.ANTIGRAVITY_CLI_BRIDGE_BIN || process.env.GEMINI_CLI_BRIDGE_GEMINI_BIN || "agy",
  timeoutMs = Number(process.env.ANTIGRAVITY_CLI_BRIDGE_TIMEOUT_MS || process.env.GEMINI_CLI_BRIDGE_TIMEOUT_MS || 120_000),
  cwd = process.cwd(),
  extraArgs = [],
}: RunAntigravityOptions): Promise<AntigravityResult> {
  if (!prompt) throw new Error("Missing prompt.");

  const args = [
    "--prompt",
    prompt,
    "--dangerously-skip-permissions",
  ];

  if (timeoutMs) {
    args.push("--print-timeout", `${Math.round(timeoutMs / 1000)}s`);
  }

  args.push(...extraArgs);

  return new Promise((resolve, reject) => {
    const child = spawn(agyBin, args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const timer = setTimeout(() => {
      settled = true;
      child.kill("SIGTERM");
      reject(new Error(`Antigravity CLI timed out after ${timeoutMs}ms.`));
    }, timeoutMs);

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });

    child.on("error", (error: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(error);
    });

    child.on("close", (code: number | null, signal: NodeJS.Signals | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      if (code !== 0) {
        reject(new Error(`Antigravity CLI failed with code ${code ?? signal}: ${stderr || stdout}`.trim()));
        return;
      }

      resolve(parseAgyOutput(stdout, stderr));
    });
  });
}

export function parseAgyOutput(stdout: string, stderr = ""): AntigravityResult {
  const trimmed = stdout.trim();
  if (!trimmed) {
    throw new Error(`Antigravity CLI returned no output.${stderr ? ` stderr: ${stderr}` : ""}`);
  }

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object") return parsed as AntigravityResult;
  } catch {
    try {
      const jsonStart = trimmed.indexOf("{");
      const jsonEnd = trimmed.lastIndexOf("}");
      if (jsonStart !== -1 && jsonEnd > jsonStart) {
        const parsed = JSON.parse(trimmed.slice(jsonStart, jsonEnd + 1));
        if (parsed && typeof parsed === "object") return parsed as AntigravityResult;
      }
    } catch {
      // fall through to text fallback
    }
  }

  return { response: trimmed };
}

export function normalizeResult({
  command,
  input,
  prompt,
  agyResult,
}: {
  command: string;
  input: string;
  prompt: string;
  agyResult: AntigravityResult;
}): NormalizedResult {
  const stats = agyResult.stats || {};
  const tools = stats.tools || {};

  return {
    ok: !agyResult.error,
    command,
    input,
    response: agyResult.response || "",
    error: agyResult.error || null,
    metadata: {
      modelNames: stats.models ? Object.keys(stats.models) : [],
      toolCalls: tools.totalCalls || 0,
      toolsUsed: tools.byName ? Object.keys(tools.byName) : [],
      prompt,
    },
    raw: agyResult,
  };
}
