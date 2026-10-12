import { activePlanForUser } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

export async function consumeCodingSession(userId: string): Promise<{ allowed: boolean; remaining: number | null }> {
  const enrollment = await activePlanForUser(userId);
  if (!enrollment) return { allowed: false, remaining: 0 };

  const limit = enrollment.plan.monthlyCodingSessions;
  if (limit < 0) return { allowed: true, remaining: null };
  if (limit === 0) return { allowed: false, remaining: 0 };

  const now = new Date();
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  await prisma.codeRunUsage.upsert({
    where: { userId_month: { userId, month } },
    create: { userId, month, sessions: 0 },
    update: {},
  });
  const used = await prisma.codeRunUsage.updateMany({
    where: { userId, month, sessions: { lt: limit } },
    data: { sessions: { increment: 1 } },
  });
  const current = await prisma.codeRunUsage.findUnique({ where: { userId_month: { userId, month } }, select: { sessions: true } });
  return { allowed: used.count === 1, remaining: Math.max(0, limit - (current?.sessions ?? limit)) };
}
