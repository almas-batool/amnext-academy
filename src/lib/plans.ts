import { Difficulty } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const DEFAULT_PLANS = [
  { slug: "basic", name: "Basic", price: "399.00", courseDifficulties: [Difficulty.BEGINNER], monthlyCodingSessions: 0, mentorshipSessions: 0, sortOrder: 1 },
  { slug: "intermediate", name: "Intermediate", price: "599.00", courseDifficulties: [Difficulty.BEGINNER, Difficulty.INTERMEDIATE], monthlyCodingSessions: 20, mentorshipSessions: 0, sortOrder: 2 },
  { slug: "advanced", name: "Advanced", price: "799.00", courseDifficulties: [Difficulty.BEGINNER, Difficulty.INTERMEDIATE, Difficulty.ADVANCED], monthlyCodingSessions: 50, mentorshipSessions: 0, sortOrder: 3 },
  { slug: "unlimited", name: "Unlimited", price: "999.00", courseDifficulties: [Difficulty.BEGINNER, Difficulty.INTERMEDIATE, Difficulty.ADVANCED], monthlyCodingSessions: -1, mentorshipSessions: 2, sortOrder: 4 },
] as const;

export async function ensureDefaultPlans(includeInactive = false) {
  await Promise.all(DEFAULT_PLANS.map((plan) => prisma.membershipPlan.upsert({
    where: { slug: plan.slug },
    create: { ...plan, courseDifficulties: [...plan.courseDifficulties], currency: "USD" },
    update: {
      name: plan.name,
      price: plan.price,
      currency: "USD",
      courseDifficulties: [...plan.courseDifficulties],
      monthlyCodingSessions: plan.monthlyCodingSessions,
      mentorshipSessions: plan.mentorshipSessions,
      sortOrder: plan.sortOrder,
    },
  })));
  await prisma.membershipPlan.updateMany({
    where: { slug: { notIn: DEFAULT_PLANS.map(({ slug }) => slug) }, active: true },
    data: { active: false },
  });
  return prisma.membershipPlan.findMany({ where: includeInactive ? {} : { active: true }, orderBy: { sortOrder: "asc" } });
}

export async function activePlanForUser(userId: string) {
  return prisma.planEnrollment.findFirst({
    where: {
      userId,
      active: true,
      payment: { status: "COMPLETED", gateway: "STRIPE", currency: "USD" },
    },
    include: { plan: true },
    orderBy: { enrolledAt: "desc" },
  });
}
