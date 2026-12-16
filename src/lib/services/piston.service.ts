// ─────────────────────────────────────────────────────────────
//  src/lib/services/piston.service.ts
//  Wraps the Piston API for multi-language code execution.
//  Set PISTON_API_URL=local (or CODING_LOCAL_EXECUTOR=1) to run
//  JS/Python on this machine when the public Piston API is blocked.
// ─────────────────────────────────────────────────────────────

import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PISTON_VERSIONS } from "@/config/constants";

const PISTON_URL =
  process.env.PISTON_API_URL ?? "https://emkc.org/api/v2/piston";

function useLocalExecutor() {
  const url = (process.env.PISTON_API_URL ?? "").trim().toLowerCase();
  return (
    url === "local" ||
    process.env.CODING_LOCAL_EXECUTOR === "1" ||
    process.env.CODING_LOCAL_EXECUTOR === "true"
  );
}

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  code: number | null;
  signal: string | null;
}

export interface RunOutput {
  language: string;
  version: string;
  run: ExecutionResult;
  compile?: ExecutionResult;
}

export interface TestResult {
  input: string;
  expected: string;
  actual: string;
  passed: boolean;
  runtime?: number;
  hidden?: boolean;
  stderr?: string;
}

/** Detect the main function name from starter/user code. */
export function detectFunctionName(language: string, code: string): string | null {
  if (language === "javascript" || language === "typescript") {
    const m =
      code.match(/function\s+([A-Za-z_]\w*)\s*\(/) ||
      code.match(/(?:const|let|var)\s+([A-Za-z_]\w*)\s*=\s*(?:async\s*)?(?:function|\()/);
    return m?.[1] ?? null;
  }
  if (language === "python") {
    const m = code.match(/def\s+([A-Za-z_]\w*)\s*\(/);
    return m?.[1] ?? null;
  }
  if (language === "java") {
    // Prefer a public method that is not main
    const m = code.match(/public\s+(?:static\s+)?[\w<>\[\]]+\s+([A-Za-z_]\w*)\s*\(/);
    if (m?.[1] && m[1] !== "main") return m[1];
    return null;
  }
  return null;
}

/**
 * Wrap user solution so stdin is read and the function result is printed.
 * Without this, function-only starters never produce stdout → tests always fail.
 */
export function wrapSolutionCode(language: string, code: string): string {
  const fn = detectFunctionName(language, code);
  if (!fn) return code;

  if (language === "javascript" || language === "typescript") {
    return `${code}

// --- AMNEXT harness (do not edit) ---
const __fs = require("fs");
const __raw = __fs.readFileSync(0, "utf8").replace(/\\r/g, "").trim();
const __lines = __raw.length ? __raw.split("\\n") : [];
function __print(v) {
  if (Array.isArray(v)) process.stdout.write(v.join(" "));
  else if (v !== undefined && v !== null) process.stdout.write(String(v));
}
function __invoke() {
  if (typeof ${fn} !== "function") throw new Error("Function ${fn} not found");
  if (__lines.length === 0) { __print(${fn}()); return; }
  if (__lines.length === 1) {
    const line = __lines[0];
    if (/^-?\\d+(\\.\\d+)?$/.test(line)) __print(${fn}(Number(line)));
    else if (/^-?\\d+(\\.\\d+)?(\\s+-?\\d+(\\.\\d+)?)+$/.test(line))
      __print(${fn}(line.split(/\\s+/).map(Number)));
    else __print(${fn}(line));
    return;
  }
  const first = __lines[0];
  const second = __lines[1];
  if (/^-?\\d+(\\.\\d+)?(\\s+-?\\d+(\\.\\d+)?)*$/.test(first) && /^-?\\d+(\\.\\d+)?$/.test(second)) {
    __print(${fn}(first.split(/\\s+/).map(Number), Number(second)));
    return;
  }
  __print(${fn}(...__lines));
}
__invoke();
`;
  }

  if (language === "python") {
    return `${code}

# --- AMNEXT harness (do not edit) ---
import sys
__raw = sys.stdin.read().replace("\\r", "").strip()
__lines = __raw.split("\\n") if __raw else []

def __print(v):
    if isinstance(v, (list, tuple)):
        sys.stdout.write(" ".join(str(x) for x in v))
    elif v is not None:
        sys.stdout.write(str(v))

def __invoke():
    if len(__lines) == 0:
        __print(${fn}())
        return
    if len(__lines) == 1:
        line = __lines[0]
        if line.replace("-", "", 1).replace(".", "", 1).isdigit():
            __print(${fn}(float(line) if "." in line else int(line)))
        elif all(p.replace("-", "", 1).replace(".", "", 1).isdigit() for p in line.split()):
            parts = [float(p) if "." in p else int(p) for p in line.split()]
            __print(${fn}(parts))
        else:
            __print(${fn}(line))
        return
    first, second = __lines[0], __lines[1]
    if all(p.replace("-", "", 1).isdigit() for p in first.split()) and second.replace("-", "", 1).isdigit():
        nums = [int(p) for p in first.split()]
        __print(${fn}(nums, int(second)))
        return
    __print(${fn}(*__lines))

__invoke()
`;
  }

  return code;
}

// ── Local executor (dev / no Docker) ───────────────────────────

async function executeLocally(
  language: string,
  source: string,
  stdin: string,
): Promise<RunOutput> {
  const supported = new Set(["javascript", "typescript", "python"]);
  if (!supported.has(language)) {
    throw new Error(
      `Local executor only supports JavaScript and Python. For ${language}, set PISTON_API_URL to a self-hosted Piston (http://127.0.0.1:2000/api/v2).`,
    );
  }

  const dir = await mkdtemp(join(tmpdir(), "amnext-code-"));
  const ext = getExtension(language === "typescript" ? "javascript" : language);
  const file = join(dir, `solution.${ext}`);
  const runSource =
    language === "typescript"
      ? source // TS starters in this app are usually plain JS-compatible
      : source;

  try {
    await writeFile(file, runSource, "utf8");
    const cmd = language === "python" ? "python" : process.execPath;
    const args = language === "python" ? [file] : [file];
    const run = await spawnCapture(cmd, args, stdin, 5_000);
    return {
      language,
      version: language === "python" ? "local-python" : process.version,
      run,
    };
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

function spawnCapture(
  command: string,
  args: string[],
  stdin: string,
  timeoutMs: number,
): Promise<ExecutionResult> {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (result: ExecutionResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      finish({
        stdout,
        stderr: stderr || `Execution timed out after ${timeoutMs}ms`,
        code: null,
        signal: "SIGKILL",
      });
    }, timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      finish({
        stdout,
        stderr: err.message,
        code: 1,
        signal: null,
      });
    });
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      finish({
        stdout,
        stderr,
        code,
        signal: signal ?? null,
      });
    });

    child.stdin.write(stdin ?? "");
    child.stdin.end();
  });
}

// ── Core execute ───────────────────────────────────────────────

export async function executeCode(
  language: string,
  code: string,
  stdin = "",
  opts?: { wrap?: boolean },
): Promise<RunOutput> {
  const lang = PISTON_VERSIONS[language] ?? { language, version: "*" };
  const ext = getExtension(language);
  const source = opts?.wrap === false ? code : wrapSolutionCode(language, code);

  if (useLocalExecutor()) {
    return executeLocally(language, source, stdin);
  }

  const res = await fetch(`${PISTON_URL}/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: lang.language,
      version: lang.version,
      files: [{ name: `solution.${ext}`, content: source }],
      stdin,
      args: [],
      compile_timeout: 10_000,
      run_timeout: 5_000,
      compile_memory_limit: -1,
      run_memory_limit: -1,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    if (res.status === 401) {
      throw new Error(
        `Public Piston API is blocked (401). For local testing set PISTON_API_URL=local in .env.local and restart the app.${text ? ` — ${text.slice(0, 120)}` : ""}`,
      );
    }
    throw new Error(`Piston error: ${res.status} ${res.statusText}${text ? ` — ${text.slice(0, 200)}` : ""}`);
  }

  return res.json() as Promise<RunOutput>;
}

// ── Test-case runner ───────────────────────────────────────────

export async function runTestCases(
  language: string,
  code: string,
  testCases: Array<{ input: string; expectedOutput: string; hidden?: boolean }>,
): Promise<{ passed: number; total: number; results: TestResult[] }> {
  const results: TestResult[] = [];
  let passed = 0;

  for (const tc of testCases) {
    const start = Date.now();
    try {
      const out = await executeCode(language, code, tc.input, { wrap: true });
      const compileErr = out.compile?.stderr?.trim() || "";
      const runErr = out.run.stderr?.trim() || "";
      const actual = (out.run.stdout ?? "").replace(/\r/g, "").trim();
      const expected = tc.expectedOutput.replace(/\r/g, "").trim();
      const ok = !compileErr && !runErr && actual === expected;
      if (ok) passed++;

      results.push({
        input: tc.hidden ? "(hidden)" : tc.input,
        expected: tc.hidden ? "(hidden)" : tc.expectedOutput,
        actual: ok || !tc.hidden ? (actual || (runErr ? "Runtime Error" : compileErr ? "Compile Error" : "(empty)")) : "(hidden)",
        passed: ok,
        runtime: Date.now() - start,
        stderr: compileErr || runErr || undefined,
        hidden: tc.hidden,
      });
    } catch (error) {
      results.push({
        input: tc.hidden ? "(hidden)" : tc.input,
        expected: tc.hidden ? "(hidden)" : tc.expectedOutput,
        actual: "Runtime Error",
        passed: false,
        hidden: tc.hidden,
        stderr: error instanceof Error ? error.message : "Execution failed",
      });
    }
  }

  return { passed, total: testCases.length, results };
}

// ── Helpers ────────────────────────────────────────────────────

function getExtension(language: string): string {
  const map: Record<string, string> = {
    javascript: "js",
    typescript: "ts",
    python: "py",
    java: "java",
    cpp: "cpp",
    c: "c",
    go: "go",
    rust: "rs",
    kotlin: "kt",
    php: "php",
    ruby: "rb",
    csharp: "cs",
    bash: "sh",
  };
  return map[language] ?? "txt";
}
