import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_PLANS, ensureDefaultPlans } from "@/lib/plans";

export async function GET() {
  try { await requireAuth(["ADMIN"]); } catch { return NextResponse.json({ error: "Forbidden" }, { status: 403 }); }
  return NextResponse.json({ data: await ensureDefaultPlans(true) });
}

export async function PATCH(req: NextRequest) {
  try { await requireAuth(["ADMIN"]); } catch { return NextResponse.json({ error: "Forbidden" }, { status: 403 }); }
  const body = await req.json();
  const { slug, name, price, courseDifficulties, monthlyCodingSessions, mentorshipSessions, active } = body;
  const fixedPlan = typeof slug === "string" ? DEFAULT_PLANS.find((plan) => plan.slug === slug) : undefined;
  if (!fixedPlan || typeof name !== "string" || !Number.isFinite(Number(price)) ||
      Number(price) !== Number(fixedPlan.price) || !Array.isArray(courseDifficulties) ||
      !courseDifficulties.every((v: unknown) => ["BEGINNER", "INTERMEDIATE", "ADVANCED"].includes(String(v))) ||
      !Number.isInteger(monthlyCodingSessions) || monthlyCodingSessions < -1 ||
      !Number.isInteger(mentorshipSessions) || mentorshipSessions < 0 || typeof active !== "boolean") {
    return NextResponse.json({ error: "Invalid plan values" }, { status: 400 });
  }
  const plan = await prisma.membershipPlan.update({
    where: { slug },
    data: { name, price, courseDifficulties, monthlyCodingSessions, mentorshipSessions, active },
  });
  return NextResponse.json({ data: plan });
}
