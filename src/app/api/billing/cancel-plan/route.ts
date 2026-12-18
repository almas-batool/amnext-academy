// POST /api/billing/cancel-plan — deactivate an active membership plan enrollment
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  planEnrollmentId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const enrollment = await prisma.planEnrollment.findFirst({
    where: {
      id: parsed.data.planEnrollmentId,
      userId: session.user.id,
    },
    include: { plan: { select: { name: true } } },
  });

  if (!enrollment) {
    return NextResponse.json({ error: "Plan enrollment not found" }, { status: 404 });
  }

  if (!enrollment.active) {
    return NextResponse.json({ message: "Plan already inactive", data: enrollment });
  }

  const updated = await prisma.planEnrollment.update({
    where: { id: enrollment.id },
    data: { active: false },
    include: { plan: { select: { name: true } } },
  });

  return NextResponse.json({
    message: `${updated.plan.name} membership cancelled`,
    data: updated,
  });
}
