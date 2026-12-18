// GET /api/billing — student purchase history + active plans
import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { roundUsd } from "@/lib/payments/training-amount";

export async function GET() {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  const [payments, plans, trainings, wallet] = await Promise.all([
    prisma.payment.findMany({
      where: { userId },
      include: {
        plan: { select: { name: true, slug: true } },
        training: { select: { title: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.planEnrollment.findMany({
      where: { userId },
      include: {
        plan: {
          select: {
            id: true,
            name: true,
            slug: true,
            price: true,
            currency: true,
            monthlyCodingSessions: true,
            mentorshipSessions: true,
            courseDifficulties: true,
          },
        },
      },
      orderBy: { enrolledAt: "desc" },
    }),
    prisma.trainingEnrollment.findMany({
      where: { userId },
      include: {
        training: { select: { title: true, slug: true, price: true, currency: true } },
      },
      orderBy: { enrolledAt: "desc" },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { walletBalance: true, walletHold: true },
    }),
  ]);

  const certIds = [
    ...new Set(payments.map((p) => p.certId).filter((id): id is string => !!id)),
  ];
  const certs = certIds.length
    ? await prisma.certification.findMany({
        where: { id: { in: certIds } },
        select: { id: true, title: true, slug: true },
      })
    : [];
  const certMap = new Map(certs.map((c) => [c.id, c]));

  const history = payments.map((p) => {
    const meta = (p.metadata as Record<string, unknown> | null) ?? {};
    const walletApplied = roundUsd(Number(meta.walletApplied ?? 0));
    const amount = roundUsd(Number(p.amount) || 0);
    const title =
      p.plan?.name ??
      p.training?.title ??
      (p.certId ? certMap.get(p.certId)?.title : null) ??
      "Purchase";

    return {
      id: p.id,
      title,
      type: p.planId ? "plan" : p.trainingId ? "training" : p.certId ? "certification" : "other",
      status: p.status,
      gateway: p.gateway,
      amount,
      walletApplied,
      currency: p.currency,
      createdAt: p.createdAt,
      orderId: p.orderId,
      gatewayId: p.gatewayId,
    };
  });

  const balance = roundUsd(Number(wallet?.walletBalance ?? 0));
  const hold = roundUsd(Number(wallet?.walletHold ?? 0));

  return NextResponse.json({
    data: {
      wallet: {
        balance,
        hold,
        available: Math.max(0, balance - hold),
      },
      plans: plans.map((pe) => ({
        id: pe.id,
        active: pe.active,
        enrolledAt: pe.enrolledAt,
        plan: {
          ...pe.plan,
          price: roundUsd(Number(pe.plan.price)),
        },
      })),
      trainings: trainings.map((t) => ({
        id: t.id,
        enrolledAt: t.enrolledAt,
        paidAmount: roundUsd(Number(t.paidAmount)),
        training: {
          ...t.training,
          price: roundUsd(Number(t.training.price)),
        },
      })),
      history,
    },
  });
}
