// src/app/api/coding/run/route.ts  – run code (optional sample tests)
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { executeCode, runTestCases } from "@/lib/services/piston.service";
import { codingAllowanceMessage, consumeCodingSession } from "@/lib/coding-allowance";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const language = typeof body.language === "string" ? body.language : "";
    const code = typeof body.code === "string" ? body.code : "";
    const stdin = typeof body.stdin === "string" ? body.stdin : "";
    const problemId = typeof body.problemId === "string" ? body.problemId : "";

    if (!language || !code) {
      return NextResponse.json({ error: "language and code are required" }, { status: 400 });
    }

    const allowance = await consumeCodingSession(session.user.id);
    if (!allowance.allowed) {
      return NextResponse.json(
        {
          error: codingAllowanceMessage(allowance) || "Coding practice requires a paid plan",
          remaining: 0,
          reason: allowance.reason,
        },
        { status: 429 },
      );
    }

    // If a problem is provided, run visible sample tests (like "Run" on LeetCode)
    if (problemId) {
      const problem = await prisma.codingProblem.findUnique({ where: { id: problemId } });
      if (!problem) {
        return NextResponse.json({ error: "Problem not found" }, { status: 404 });
      }

      const allCases = (problem.testCases as Array<{
        input: string;
        expectedOutput: string;
        hidden?: boolean;
      }>) ?? [];
      const sampleCases = allCases.filter((tc) => !tc.hidden);
      const cases = sampleCases.length > 0 ? sampleCases : allCases.slice(0, 1);

      if (cases.length === 0) {
        const result = await executeCode(language, code, stdin, { wrap: false });
        const stderr = result.compile?.stderr || result.run.stderr || "";
        return NextResponse.json({
          data: {
            stdout: result.run.stdout ?? "",
            stderr,
            status: stderr ? "ERROR" : "RAN",
            mode: "execute",
          },
        });
      }

      const { passed, total, results } = await runTestCases(language, code, cases);
      return NextResponse.json({
        data: {
          passed,
          total,
          results,
          status: passed === total ? "ACCEPTED" : "WRONG_ANSWER",
          mode: "sample",
          stdout: results.map((r, i) => `Test ${i + 1}: ${r.passed ? "Passed" : "Failed"}`).join("\n"),
        },
      });
    }

    const result = await executeCode(language, code, stdin, { wrap: false });
    const stderr = (result.compile?.stderr || result.run.stderr || "").trim();
    return NextResponse.json({
      data: {
        stdout: result.run.stdout ?? "",
        stderr,
        status: stderr ? "ERROR" : "RAN",
        mode: "execute",
        run: result.run,
        compile: result.compile,
      },
    });
  } catch (error) {
    console.error("[coding/run]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to run code" },
      { status: 500 },
    );
  }
}
