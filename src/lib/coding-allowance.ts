import { activePlanForUser } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

export type CodingAllowance = {
  allowed: boolean;
  remaining: number | null;
  reason?: "no_plan" | "plan_no_coding" | "limit_reached";
  planSlug?: string | null;
  planName?: string | null;
  monthlyLimit?: number | null;
};

/** Check coding allowance without consuming a session. */
export async function getCodingAllowance(userId: string): Promise<CodingAllowance> {
  const enrollment = await activePlanForUser(userId);
  if (!enrollment) {
    return {
      allowed: false,
      remaining: 0,
      reason: "no_plan",
      planSlug: null,
      planName: null,
      monthlyLimit: 0,
    };
  }

  const limit = enrollment.plan.monthlyCodingSessions;
  if (limit < 0) {
    return {
      allowed: true,
      remaining: null,
      planSlug: enrollment.plan.slug,
      planName: enrollment.plan.name,
      monthlyLimit: -1,
    };
  }
  if (limit === 0) {
    return {
      allowed: false,
      remaining: 0,
      reason: "plan_no_coding",
      planSlug: enrollment.plan.slug,
      planName: enrollment.plan.name,
      monthlyLimit: 0,
    };
  }

  const now = new Date();
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const usage = await prisma.codeRunUsage.findUnique({
    where: { userId_month: { userId, month } },
    select: { sessions: true },
  });
  const used = usage?.sessions ?? 0;
  const remaining = Math.max(0, limit - used);
  if (remaining <= 0) {
    return {
      allowed: false,
      remaining: 0,
      reason: "limit_reached",
      planSlug: enrollment.plan.slug,
      planName: enrollment.plan.name,
      monthlyLimit: limit,
    };
  }
  return {
    allowed: true,
    remaining,
    planSlug: enrollment.plan.slug,
    planName: enrollment.plan.name,
    monthlyLimit: limit,
  };
}

export function codingAllowanceMessage(info: CodingAllowance) {
  if (info.allowed) return null;
  if (info.reason === "no_plan") {
    return "Coding Run/Submit requires an active membership plan with coding practice (Intermediate or higher).";
  }
  if (info.reason === "plan_no_coding") {
    return `${info.planName ?? "This"} plan does not include coding practice. Upgrade to Intermediate or higher.`;
  }
  return "Monthly coding allowance has been reached for this plan. It resets next month, or upgrade for more sessions.";
}

export async function consumeCodingSession(userId: string): Promise<CodingAllowance> {
  const current = await getCodingAllowance(userId);
  if (!current.allowed) return current;

  const enrollment = await activePlanForUser(userId);
  if (!enrollment) {
    return { allowed: false, remaining: 0, reason: "no_plan", monthlyLimit: 0 };
  }

  const limit = enrollment.plan.monthlyCodingSessions;
  if (limit < 0) {
    return {
      allowed: true,
      remaining: null,
      planSlug: enrollment.plan.slug,
      planName: enrollment.plan.name,
      monthlyLimit: -1,
    };
  }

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
  const row = await prisma.codeRunUsage.findUnique({
    where: { userId_month: { userId, month } },
    select: { sessions: true },
  });
  const remaining = Math.max(0, limit - (row?.sessions ?? limit));
  if (used.count !== 1) {
    return {
      allowed: false,
      remaining: 0,
      reason: "limit_reached",
      planSlug: enrollment.plan.slug,
      planName: enrollment.plan.name,
      monthlyLimit: limit,
    };
  }
  return {
    allowed: true,
    remaining,
    planSlug: enrollment.plan.slug,
    planName: enrollment.plan.name,
    monthlyLimit: limit,
  };
}
