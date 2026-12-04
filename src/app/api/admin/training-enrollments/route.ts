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

  const enrollments = await prisma.trainingEnrollment.findMany({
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
      ...(status !== "all"
        ? status === "FREE"
          ? { OR: [{ paymentId: null }, { paidAmount: 0 }] }
          : { payment: { status: status as "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED" } }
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
      enrollments: enrollments.map((row) => ({
        ...row,
        paidAmount: Number(row.paidAmount),
        training: row.training
          ? { ...row.training, price: Number(row.training.price) }
          : null,
        payment: row.payment
          ? { ...row.payment, amount: Number(row.payment.amount) }
          : null,
      })),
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
