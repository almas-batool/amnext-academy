// GET /api/settings/export — download a JSON copy of the signed-in user's data
import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  const [
    user,
    profile,
    enrollments,
    certificates,
    payments,
    planEnrollments,
    trainingEnrollments,
    examAttempts,
    walletTransactions,
    posts,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        walletBalance: true,
        walletHold: true,
      },
    }),
    prisma.profile.findUnique({ where: { userId } }),
    prisma.enrollment.findMany({
      where: { userId },
      include: { cert: { select: { title: true, slug: true } } },
    }),
    prisma.certificate.findMany({
      where: { userId },
      include: { cert: { select: { title: true } } },
    }),
    prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.planEnrollment.findMany({
      where: { userId },
      include: { plan: { select: { name: true, slug: true } } },
    }),
    prisma.trainingEnrollment.findMany({
      where: { userId },
      include: { training: { select: { title: true, slug: true } } },
    }),
    prisma.examAttempt.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      take: 100,
    }),
    prisma.walletTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.communityPost.findMany({
      where: { userId },
      select: { id: true, title: true, createdAt: true },
      take: 100,
    }),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    user,
    profile,
    enrollments,
    certificates,
    payments,
    planEnrollments,
    trainingEnrollments,
    examAttempts,
    walletTransactions,
    communityPosts: posts,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="amnext-data-export-${userId.slice(0, 8)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
