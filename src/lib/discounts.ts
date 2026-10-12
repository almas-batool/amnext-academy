import { prisma } from "@/lib/prisma";

export async function getCoursePrice(certification: { id: string; category: string; difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED"; price: unknown }) {
  const now = new Date();
  const offers = await prisma.discountOffer.findMany({
    where: {
      active: true,
      startsAt: { lte: now },
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        { OR: [
          { certId: certification.id },
          { certId: null, category: certification.category, difficulty: null },
          { certId: null, category: null, difficulty: certification.difficulty },
          { certId: null, category: null, difficulty: null },
        ] }],
    },
    orderBy: [{ certId: "desc" }, { createdAt: "desc" }],
  });
  const listPrice = Number(certification.price);
  let best = { price: listPrice, offerId: null as string | null };
  for (const offer of offers) {
    const price = offer.fixedPrice != null
      ? Number(offer.fixedPrice)
      : Math.max(0, listPrice * (1 - Number(offer.percentOff ?? 0) / 100));
    const rounded = Math.round(price * 100) / 100;
    if (rounded < best.price) best = { price: rounded, offerId: offer.id };
  }
  return { listPrice, ...best };
}
