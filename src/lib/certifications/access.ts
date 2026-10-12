import { prisma } from "@/lib/prisma";

export function isFreeChapterOrder(order: number) {
  return order === 1 || order === 2;
}

export async function hasFullCourseAccess(userId: string, certId: string) {
  const [certification, enrollment] = await Promise.all([
    prisma.certification.findUnique({
      where: { id: certId },
      select: { price: true, category: true, difficulty: true },
    }),
    prisma.enrollment.findUnique({
      where: { userId_certId: { userId, certId } },
      select: { id: true, paidAmount: true, offerId: true },
    }),
  ]);

  if (!certification) return false;

  if (enrollment) {
    if (Number(certification.price) === 0 && Number(enrollment.paidAmount) === 0) return true;
    if (enrollment.offerId && Number(enrollment.paidAmount) === 0) {
      const offer = await prisma.discountOffer.findFirst({
        where: {
          id: enrollment.offerId,
          AND: [
            { OR: [
              { certId },
              { certId: null, category: certification.category, difficulty: null },
              { certId: null, category: null, difficulty: certification.difficulty },
              { certId: null, category: null, difficulty: null },
            ] },
            { OR: [{ percentOff: { gte: 100 } }, { fixedPrice: 0 }] },
          ],
        },
        select: { id: true },
      });
      if (offer) return true;
    }

    const successfulPayment = await prisma.payment.findFirst({
      where: {
        userId,
        certId,
        gateway: "STRIPE",
        status: "COMPLETED",
        amount: enrollment.paidAmount,
        currency: "USD",
      },
      select: { id: true },
    });
    if (successfulPayment) return true;
  }

  const plan = await prisma.planEnrollment.findFirst({
    where: {
      userId,
      active: true,
      plan: { courseDifficulties: { has: certification.difficulty } },
      payment: { status: "COMPLETED", gateway: "STRIPE", currency: "USD" },
    },
    select: { id: true },
  });
  return plan !== null;
}
