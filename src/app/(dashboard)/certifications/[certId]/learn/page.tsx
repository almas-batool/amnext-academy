import { notFound, redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { hasFullCourseAccess, isFreeChapterOrder } from "@/lib/certifications/access";
import { prisma } from "@/lib/prisma";
import { WorkspaceClient } from "@/components/workspace/workspace-client";

export const metadata = { title: "Learning Workspace" };

export default async function LearnPage({
  params,
  searchParams,
}: {
  params: { certId: string };
  searchParams: { chapter?: string };
}) {
  const session = await getAuthSession();
  const requestedChapter = searchParams.chapter
    ? await prisma.chapter.findFirst({
        where: { id: searchParams.chapter, certId: params.certId },
        select: { id: true, order: true },
      })
    : null;
  if (searchParams.chapter && !requestedChapter) notFound();

  const hasFullAccess = session
    ? await hasFullCourseAccess(session.user.id, params.certId)
    : false;
  if (requestedChapter && !isFreeChapterOrder(requestedChapter.order) && !hasFullAccess)
    redirect(`/courses/${params.certId}#modules`);

  const cert = await prisma.certification.findUnique({
    where: { id: params.certId },
    include: {
      chapters: {
        where: hasFullAccess ? {} : { order: { in: [1, 2] } },
        orderBy: { order: "asc" },
      },
      codingProblems: { orderBy: { difficulty: "asc" }, take: 1 },
      assessments: {
        select: {
          id: true,
          title: true,
          type: true,
          passMark: true,
          timeLimit: true,
          maxAttempts: true,
          _count: { select: { questions: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!cert || cert.status !== "PUBLISHED") notFound();

  const attempts = session
    ? await prisma.examAttempt.findMany({
        where: {
          userId: session.user.id,
          assessmentId: { in: cert.assessments.map((assessment) => assessment.id) },
        },
        orderBy: { completedAt: "desc" },
      })
    : [];
  const latestAttempt = new Map<string, (typeof attempts)[number]>();
  for (const attempt of attempts) {
    if (!latestAttempt.has(attempt.assessmentId)) latestAttempt.set(attempt.assessmentId, attempt);
  }
  const assessmentsWithStatus = cert.assessments.map((assessment) => ({
    ...assessment,
    latestAttempt: latestAttempt.get(assessment.id)
      ? {
          score: latestAttempt.get(assessment.id)!.score,
          passed: latestAttempt.get(assessment.id)!.passed,
        }
      : null,
  }));
  const activeChapter = requestedChapter
    ? cert.chapters.find((chapter) => chapter.id === requestedChapter.id) ?? null
    : cert.chapters[0] ?? null;

  return (
    <WorkspaceClient
      cert={cert as any}
      chapters={cert.chapters as any}
      activeChapter={activeChapter as any}
      firstProblem={cert.codingProblems[0] ?? null}
      assessments={assessmentsWithStatus as any}
      userId={session?.user.id ?? ""}
    />
  );
}