import { prisma } from "@/lib/prisma";

/**
 * Recompute enrollment.progress from unique chapter_read XP rows for this cert.
 * progress is 0..1 based on chapters read / total chapters.
 */
export async function syncEnrollmentProgressFromChapters(
  userId: string,
  certId: string,
) {
  const [totalChapters, chapters, reads] = await Promise.all([
    prisma.chapter.count({ where: { certId } }),
    prisma.chapter.findMany({ where: { certId }, select: { id: true } }),
    prisma.xPTransaction.findMany({
      where: { userId, reason: "chapter_read" },
      select: { metadata: true },
    }),
  ]);

  if (totalChapters <= 0) {
    return { progress: 0, readCount: 0, totalChapters: 0, chapterIds: [] as string[] };
  }

  const certChapterIds = new Set(chapters.map((c) => c.id));
  const readChapterIds = new Set<string>();

  for (const row of reads) {
    const meta = (row.metadata ?? {}) as Record<string, unknown>;
    const chapterId = typeof meta.chapterId === "string" ? meta.chapterId : null;
    if (!chapterId || !certChapterIds.has(chapterId)) continue;
    // Prefer rows tagged with this certId; also accept legacy rows without certId
    if (meta.certId && meta.certId !== certId) continue;
    readChapterIds.add(chapterId);
  }

  const chapterIds = [...readChapterIds];
  const readCount = chapterIds.length;
  const progress = Math.min(1, Math.max(0, readCount / totalChapters));

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_certId: { userId, certId } },
  });

  if (!enrollment) {
    return { progress, readCount, totalChapters, chapterIds };
  }

  const updated = await prisma.enrollment.update({
    where: { id: enrollment.id },
    data: {
      progress,
      ...(progress >= 1 && !enrollment.completedAt
        ? { completedAt: new Date() }
        : {}),
    },
  });

  return {
    progress: Number(updated.progress),
    readCount,
    totalChapters,
    chapterIds,
  };
}
