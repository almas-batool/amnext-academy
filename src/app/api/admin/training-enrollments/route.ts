import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getAuthSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  const search = (searchParams.get("search") ?? "").trim();
  const status = (searchParams.get("status") ?? "all").trim();
  const trainingId = (searchParams.get("trainingId") ?? "").trim();

  const enrollmentsRaw = await prisma.trainingEnrollment.findMany({
    where: {
      ...(trainingId ? { trainingId } : {}),
      ...(search
        ? {
            OR: [
              { user: { email: { contains: search, mode: "insensitive" } } },
              { user: { name: { contains: search, mode: "insensitive" } } },
              { training: { title: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
      ...(status !== "all" &&
      status !== "FREE" &&
      status !== "PARTIAL" &&
      status !== "PAID"
        ? { payment: { status: status as "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED" } }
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
      training: {
        select: {
          id: true,
          title: true,
          slug: true,
          category: true,
          format: true,
          price: true,
          currency: true,
        },
      },
      payment: {
        select: {
          id: true,
          status: true,
          amount: true,
          currency: true,
          gateway: true,
          gatewayId: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
    orderBy: { enrolledAt: "desc" },
    take: 200,
  });

  const enrollments = enrollmentsRaw.filter((row) => {
    const listPrice = Number(row.training.price);
    const paid = Number(row.paidAmount);
    const remaining = Math.round((listPrice - paid) * 100) / 100;
    if (status === "FREE") return listPrice === 0 || (paid === 0 && !row.paymentId);
    if (status === "PARTIAL") return listPrice > 0 && paid > 0 && remaining > 0;
    if (status === "PAID" || status === "COMPLETED") {
      return listPrice > 0 && remaining <= 0;
    }
    return true;
  });

  // Pending/failed training checkouts that never became enrollments yet
  const pendingPayments = await prisma.payment.findMany({
    where: {
      trainingId: { not: null },
      status: { in: ["PENDING", "FAILED"] },
      trainingEnrollment: null,
      ...(trainingId ? { trainingId } : {}),
      ...(search
        ? {
            OR: [
              { user: { email: { contains: search, mode: "insensitive" } } },
              { user: { name: { contains: search, mode: "insensitive" } } },
              { training: { title: { contains: search, mode: "insensitive" } } },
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
      training: {
        select: {
          id: true,
          title: true,
          slug: true,
          category: true,
          format: true,
          price: true,
          currency: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({
    data: {
      enrollments: enrollments.map((row) => {
        const listPrice = Number(row.training.price);
        const paidAmount = Number(row.paidAmount);
        const remaining = Math.max(0, Math.round((listPrice - paidAmount) * 100) / 100);
        const balanceStatus =
          listPrice === 0
            ? "FREE"
            : remaining <= 0
              ? "PAID"
              : paidAmount > 0
                ? "PARTIAL"
                : "UNPAID";
        return {
          ...row,
          paidAmount,
          remaining,
          balanceStatus,
          training: row.training
            ? { ...row.training, price: listPrice }
            : null,
          payment: row.payment
            ? { ...row.payment, amount: Number(row.payment.amount) }
            : null,
        };
      }),
      pendingPayments: pendingPayments.map((row) => ({
        ...row,
        amount: Number(row.amount),
        training: row.training
          ? { ...row.training, price: Number(row.training.price) }
          : null,
      })),
    },
  });
}
