// ─────────────────────────────────────────────────────────────
//  src/components/workspace/code-panel-old.tsx
//  Monaco-style code editor panel with Piston execution.
// ─────────────────────────────────────────────────────────────
"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import {
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { SUPPORTED_LANGUAGES } from "@/config/constants";
import type { CodingProblem } from "@prisma/client";
import dynamic from "next/dynamic";
import { EditorSkeleton } from "@/components/ui/page-skeletons";
import { cn } from "@/lib/utils";

type AllowanceInfo = {
  allowed: boolean;
  remaining: number | null;
  reason?: string;
  planName?: string | null;
  message?: string | null;
};

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <EditorSkeleton />,
});

interface Props {
  problem: CodingProblem | null;
  certId: string;
}

type TabKey = "problem" | "output";

type OutputState = {
  stdout?: string;
  stderr?: string;
  results?: Array<{
    passed: boolean;
    expected?: string;
    actual?: string;
    hidden?: boolean;
    stderr?: string;
  }>;
  passed?: number;
  total?: number;
  status?: "ACCEPTED" | "WRONG_ANSWER" | "ERROR" | "RAN";
  mode?: string;
};

const DEFAULT_CODE: Record<string, string> = {
  javascript: "// Write your solution here\n\n",
  python: "# Write your solution here\n\n",
  java: "public class Solution {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}\n",
  cpp: "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n",
};

function outputDotClass(output: OutputState | null) {
  if (!output?.status) return "";
  if (output.status === "ACCEPTED") return "bg-emerald-400";
  if (output.status === "RAN") return "bg-sky-400";
  if (output.status === "WRONG_ANSWER" || output.status === "ERROR") return "bg-red-400";
  return "bg-muted-foreground";
}

export function CodePanel({ problem }: Props) {
  const { toast } = useToast();
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState(() => {
    if (!problem) return DEFAULT_CODE.javascript;
    const starter = problem.starterCode as Record<string, string>;
    return starter?.javascript ?? DEFAULT_CODE.javascript ?? "// Start coding\n";
  });
  const [tab, setTab] = useState<TabKey>("problem");
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [output, setOutput] = useState<OutputState | null>(null);
  const [allowance, setAllowance] = useState<AllowanceInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/coding/allowance", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled) setAllowance(json.data ?? { allowed: false });
      })
      .catch(() => {
        if (!cancelled) setAllowance({ allowed: false, remaining: 0, message: "Unable to check plan" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const canRun = allowance?.allowed === true;

  const handleLangChange = (lang: string) => {
    setLanguage(lang);
    if (problem) {
      const starter = problem.starterCode as Record<string, string>;
      setCode(starter?.[lang] ?? DEFAULT_CODE[lang] ?? "// Start coding\n");
    } else {
      setCode(DEFAULT_CODE[lang] ?? "// Start coding\n");
    }
    setOutput(null);
  };

  const runCode = useCallback(async () => {
    if (!canRun) {
      toast({
        title: "Paid plan required",
        description:
          allowance?.message ||
          "Coding Run/Submit needs Intermediate plan or higher.",
        variant: "destructive",
      });
      setTab("output");
      setOutput({
        status: "ERROR",
        stderr:
          allowance?.message ||
          "Coding Run/Submit requires an active membership plan with coding practice (Intermediate or higher).",
      });
      return;
    }
    setRunning(true);
    setTab("output");
    try {
      const res = await fetch("/api/coding/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          code,
          problemId: problem?.id,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOutput({
          status: "ERROR",
          stderr: json.error || "Unable to run code",
        });
        toast({
          title: "Run failed",
          description: json.error || "Unable to run code",
          variant: "destructive",
        });
        return;
      }

      const data = json.data ?? {};
      setOutput({
        stdout: data.stdout,
        stderr: data.stderr,
        results: data.results,
        passed: data.passed,
        total: data.total,
        status: data.status ?? (data.stderr ? "ERROR" : "RAN"),
        mode: data.mode,
      });

      if (data.mode === "sample") {
        if (data.status === "ACCEPTED") {
          toast({ title: "Sample tests passed" });
        } else {
          toast({
            title: "Sample tests failed",
            description: `${data.passed ?? 0}/${data.total ?? 0} passed`,
            variant: "destructive",
          });
        }
      }
    } catch {
      setOutput({ status: "ERROR", stderr: "Execution error" });
      toast({ title: "Execution error", variant: "destructive" });
    } finally {
      setRunning(false);
    }
  }, [language, code, problem?.id, toast, canRun, allowance?.message]);

  const submitCode = useCallback(async () => {
    if (!problem) return;
    if (!canRun) {
      toast({
        title: "Paid plan required",
        description:
          allowance?.message ||
          "Coding Run/Submit needs Intermediate plan or higher.",
        variant: "destructive",
      });
      setTab("output");
      setOutput({
        status: "ERROR",
        stderr:
          allowance?.message ||
          "Coding Run/Submit requires an active membership plan with coding practice (Intermediate or higher).",
      });
      return;
    }
    setSubmitting(true);
    setTab("output");
    try {
      const res = await fetch("/api/coding/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, language, code }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOutput({
          status: "ERROR",
          stderr: json.error || "Unable to submit",
        });
        toast({
          title: "Submission error",
          description: json.error || "Unable to submit",
          variant: "destructive",
        });
        return;
      }

      setOutput({
        results: json.data?.results,
        passed: json.data?.passed,
        total: json.data?.total,
        status: json.data?.status,
      });

      if (json.data?.status === "ACCEPTED") {
        toast({ title: "All tests passed!" });
      } else {
        toast({
          title: "Some tests failed",
          description: `${json.data?.passed ?? 0}/${json.data?.total ?? 0} passed`,
          variant: "destructive",
        });
      }
    } catch {
      setOutput({ status: "ERROR", stderr: "Submission error" });
      toast({ title: "Submission error", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }, [problem, language, code, toast, canRun, allowance?.message]);

  const resetCode = () => {
    if (problem) {
      const starter = problem.starterCode as Record<string, string>;
      setCode(starter?.[language] ?? DEFAULT_CODE[language] ?? "");
    } else {
      setCode(DEFAULT_CODE[language] ?? "");
    }
    setOutput(null);
  };

  return (
    <div className="flex h-full flex-col bg-background">
      {allowance && !allowance.allowed ? (
        <div className="shrink-0 border-b border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <p className="font-medium">Coding Run/Submit is a paid-plan feature</p>
          <p className="mt-0.5 text-amber-100/80">
            {allowance.message ||
              "Requires Intermediate or higher. Basic includes courses only (0 coding sessions)."}
          </p>
          <Button asChild size="sm" variant="outline" className="mt-2 h-7 text-xs">
            <Link href="/pricing">View plans</Link>
          </Button>
        </div>
      ) : null}

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <Select value={language} onValueChange={handleLangChange}>
          <SelectTrigger className="h-7 w-32 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SUPPORTED_LANGUAGES.map((l) => (
              <SelectItem key={l.value} value={l.value} className="text-xs">
                {l.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="ml-auto flex items-center gap-1">
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 px-2.5 text-xs"
            onClick={resetCode}
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 gap-1 px-2.5 text-xs"
            onClick={runCode}
            disabled={running || submitting || allowance?.allowed === false}
          >
            {running ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Play className="h-3 w-3" />
            )}
            Run
          </Button>
          {problem && (
            <Button
              size="sm"
              variant="gradient"
              className="h-7 gap-1 px-2.5 text-xs"
              onClick={submitCode}
              disabled={running || submitting || allowance?.allowed === false}
            >
              {submitting ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Send className="h-3 w-3" />
              )}
              Submit
            </Button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <MonacoEditor
          height="100%"
          language={language === "cpp" ? "cpp" : language}
          value={code}
          onChange={(v) => setCode(v ?? "")}
          theme="vs-dark"
          options={{
            fontSize: 13,
            minimap: { enabled: false },
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: "on",
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>

      <div className="flex h-48 shrink-0 flex-col border-t border-border">
        <div className="flex shrink-0 gap-1 border-b border-border px-3 py-1.5">
          {(["problem", "output"] as TabKey[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "rounded px-2.5 py-1 text-xs capitalize",
                tab === t
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t}
              {t === "output" && output?.status ? (
                <span
                  className={cn(
                    "ml-1.5 inline-block h-1.5 w-1.5 rounded-full",
                    outputDotClass(output),
                  )}
                />
              ) : null}
            </button>
          ))}
        </div>

        <ScrollArea className="flex-1 p-3">
          {tab === "problem" ? (
            problem ? (
              <div className="space-y-2 text-xs">
                <p className="text-sm font-semibold">{problem.title}</p>
                <Badge
                  variant={
                    problem.difficulty === "BEGINNER"
                      ? "success"
                      : problem.difficulty === "INTERMEDIATE"
                        ? "warning"
                        : "destructive"
                  }
                  className="text-[10px]"
                >
                  {problem.difficulty}
                </Badge>
                <div className="font-mono text-[11px] leading-relaxed text-muted-foreground whitespace-pre-wrap">
                  {problem.description
                    .replace(/#{1,3} /g, "")
                    .replace(/\*\*/g, "")
                    .slice(0, 600)}
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No problem loaded. Use the coding practice section for challenges.
              </p>
            )
          ) : (
            <div className="space-y-2 font-mono text-xs">
              {running || submitting ? (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Running…
                </p>
              ) : output ? (
                <>
                  {output.results && output.results.length > 0 ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        {output.status === "ACCEPTED" ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-400" />
                        )}
                        <span className="font-semibold">
                          {output.passed}/{output.total} tests passed
                          {output.mode === "sample" ? " (sample)" : ""}
                        </span>
                      </div>
                      {output.results.map((r, i) => (
                        <div
                          key={i}
                          className={cn(
                            "rounded p-2 text-[11px]",
                            r.passed
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-red-500/10 text-red-400",
                          )}
                        >
                          Test {i + 1}: {r.passed ? "Passed" : "Failed"}
                          {!r.hidden && !r.passed ? (
                            <div className="mt-1 space-y-0.5 text-muted-foreground">
                              <div>
                                Expected:{" "}
                                <span className="text-foreground">{r.expected}</span>
                              </div>
                              <div>
                                Got:{" "}
                                <span className="text-foreground">{r.actual}</span>
                              </div>
                              {r.stderr ? (
                                <div className="text-red-400">{r.stderr}</div>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {output.stdout && !output.results?.length ? (
                    <div>
                      <p className="mb-1 text-muted-foreground">stdout:</p>
                      <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-muted p-2 text-[11px]">
                        {output.stdout}
                      </pre>
                    </div>
                  ) : null}

                  {output.stderr ? (
                    <div>
                      <p className="mb-1 text-red-400">stderr:</p>
                      <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-red-500/10 p-2 text-[11px] text-red-400">
                        {output.stderr}
                      </pre>
                    </div>
                  ) : null}

                  {!output.results?.length &&
                  !output.stdout &&
                  !output.stderr &&
                  output.status === "RAN" ? (
                    <p className="text-muted-foreground">
                      Code ran successfully with no printed output. Use{" "}
                      <code className="rounded bg-muted px-1">console.log</code> /{" "}
                      <code className="rounded bg-muted px-1">print</code>, or click{" "}
                      <strong>Submit</strong> to grade against test cases.
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="text-muted-foreground">
                  Click <strong>Run</strong> to check sample tests, or{" "}
                  <strong>Submit</strong> to grade all tests.
                </p>
              )}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
}
