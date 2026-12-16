import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { roundUsd } from "@/lib/payments/training-amount";

function paymentSplit(payment: {
  amount: unknown;
  gateway: string;
  metadata: unknown;
} | null) {
  if (!payment) {
    return { chargeAmount: 0, cardPaid: 0, walletPaid: 0 };
  }
  const meta = (payment.metadata as Record<string, unknown> | null) ?? {};
  const stripePaid = roundUsd(Number(payment.amount) || 0);
  const walletApplied = roundUsd(Number(meta.walletApplied ?? 0));
  const chargeAmount = roundUsd(
    Number(
      meta.chargeAmount ??
        (payment.gateway === "WALLET" ? walletApplied || stripePaid : stripePaid + walletApplied),
    ),
  );
  const cardPaid = payment.gateway === "WALLET" ? 0 : stripePaid;
  const walletPaid =
    payment.gateway === "WALLET"
      ? chargeAmount || walletApplied || stripePaid
      : walletApplied;
  return {
    chargeAmount: chargeAmount || roundUsd(cardPaid + walletPaid),
    cardPaid: roundUsd(cardPaid),
    walletPaid: roundUsd(walletPaid),
  };
}

export async function GET(req: NextRequest) {
  const session = await getAuthSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  const search = (searchParams.get("search") ?? "").trim();
  const status = (searchParams.get("status") ?? "all").trim();
  const certId = (searchParams.get("certId") ?? "").trim();

  const enrollmentsRaw = await prisma.enrollment.findMany({
    where: {
      ...(certId ? { certId } : {}),
      ...(search
        ? {
            OR: [
              { user: { email: { contains: search, mode: "insensitive" } } },
              { user: { name: { contains: search, mode: "insensitive" } } },
              { cert: { title: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          image: true,
          emailVerified: true,
          createdAt: true,
          profile: {
            select: {
              bio: true,
              xp: true,
              level: true,
              streak: true,
              avatar: true,
              lastActive: true,
            },
          },
        },
      },
      cert: {
        select: {
          id: true,
          title: true,
          slug: true,
          category: true,
          price: true,
          currency: true,
          totalChapters: true,
          status: true,
        },
      },
    },
    orderBy: { enrolledAt: "desc" },
    take: 200,
  });

  const pairs = enrollmentsRaw.map((e) => ({ userId: e.userId, certId: e.certId }));
  const payments =
    pairs.length === 0
      ? []
      : await prisma.payment.findMany({
          where: {
            status: "COMPLETED",
            OR: pairs.map((p) => ({ userId: p.userId, certId: p.certId })),
          },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            userId: true,
            certId: true,
            status: true,
            amount: true,
            currency: true,
            gateway: true,
            gatewayId: true,
            metadata: true,
            createdAt: true,
            updatedAt: true,
          },
        });

  const paymentByKey = new Map<string, (typeof payments)[number]>();
  for (const payment of payments) {
    if (!payment.certId) continue;
    const key = `${payment.userId}:${payment.certId}`;
    if (!paymentByKey.has(key)) paymentByKey.set(key, payment);
  }

  const enrollments = enrollmentsRaw
    .map((row) => {
      const progressPct = Math.round(Math.min(1, Math.max(0, Number(row.progress) || 0)) * 100);
      const listPrice = roundUsd(Number(row.cert.price));
      const paidAmount = roundUsd(Number(row.paidAmount));
      const payment = paymentByKey.get(`${row.userId}:${row.certId}`) ?? null;
      const split = paymentSplit(payment);
      const progressStatus = row.completedAt
        ? ("COMPLETED" as const)
        : progressPct <= 0
          ? ("NOT_STARTED" as const)
          : progressPct >= 100
            ? ("COMPLETED" as const)
            : ("IN_PROGRESS" as const);

      return {
        id: row.id,
        enrolledAt: row.enrolledAt,
        completedAt: row.completedAt,
        paidAmount,
        listPrice,
        progress: Number(row.progress) || 0,
        progressPct,
        progressStatus,
        user: row.user,
        cert: {
          ...row.cert,
          price: listPrice,
        },
        payment: payment
          ? {
              id: payment.id,
              status: payment.status,
              amount: Number(payment.amount),
              currency: payment.currency,
              gateway: payment.gateway,
              gatewayId: payment.gatewayId,
              createdAt: payment.createdAt,
              updatedAt: payment.updatedAt,
              ...split,
            }
          : null,
      };
    })
    .filter((row) => {
      if (status === "COMPLETED") return row.progressStatus === "COMPLETED";
      if (status === "IN_PROGRESS") return row.progressStatus === "IN_PROGRESS";
      if (status === "NOT_STARTED") return row.progressStatus === "NOT_STARTED";
      if (status === "PAID") return row.listPrice > 0 && row.paidAmount + 0.001 >= row.listPrice;
      if (status === "FREE") return row.listPrice === 0 || row.paidAmount === 0;
      return true;
    });

  const pendingPayments = await prisma.payment.findMany({
    where: {
      certId: { not: null },
      status: { in: ["PENDING", "FAILED"] },
      ...(certId ? { certId } : {}),
      ...(search
        ? {
            OR: [
              { user: { email: { contains: search, mode: "insensitive" } } },
              { user: { name: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          image: true,
          emailVerified: true,
          createdAt: true,
          profile: {
            select: {
              bio: true,
              xp: true,
              level: true,
              streak: true,
              avatar: true,
              lastActive: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const pendingCertIds = [
    ...new Set(pendingPayments.map((p) => p.certId).filter((id): id is string => !!id)),
  ];
  const pendingCerts = await prisma.certification.findMany({
    where: { id: { in: pendingCertIds } },
    select: { id: true, title: true, slug: true, category: true, price: true, currency: true },
  });
  const pendingCertMap = new Map(pendingCerts.map((c) => [c.id, c]));

  return NextResponse.json({
    data: {
      enrollments,
      pendingPayments: pendingPayments.map((p) => {
        const cert = p.certId ? pendingCertMap.get(p.certId) : null;
        const split = paymentSplit(p);
        return {
          id: p.id,
          status: p.status,
          amount: Number(p.amount),
          currency: p.currency,
          gateway: p.gateway,
          gatewayId: p.gatewayId,
          createdAt: p.createdAt,
          user: p.user,
          cert: cert
            ? { ...cert, price: Number(cert.price) }
            : null,
          ...split,
        };
      }),
    },
  });
}
