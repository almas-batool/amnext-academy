import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activePlanForUser, DEFAULT_PLANS } from "@/lib/plans";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [storedPlans, session] = await Promise.all([
      prisma.membershipPlan.findMany({ orderBy: { sortOrder: "asc" } }),
      getAuthSession(),
    ]);
    const plans = storedPlans.length
      ? storedPlans.filter((plan) => plan.active)
      : DEFAULT_PLANS.map((plan) => ({ ...plan, currency: "USD" }));
    const active = session?.user?.id ? await activePlanForUser(session.user.id) : null;

    return NextResponse.json({
      data: {
        plans: plans.map(({ slug, name, price, currency, courseDifficulties, monthlyCodingSessions, mentorshipSessions }) => ({
          slug, name, price: Number(price), currency, courseDifficulties, monthlyCodingSessions, mentorshipSessions,
        })),
        activePlan: active?.plan.slug ?? null,
      },
    });
  } catch (error) {
    console.error("Failed to load pricing plans:", error);
    return NextResponse.json({ error: "Unable to load pricing plans" }, { status: 500 });
  }
}
