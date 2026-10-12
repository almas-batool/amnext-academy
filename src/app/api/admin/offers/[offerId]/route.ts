import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: { offerId: string } }) {
  try { await requireAuth(["ADMIN"]); } catch { return NextResponse.json({ error: "Forbidden" }, { status: 403 }); }
  const body = await req.json();
  if (typeof body.active === "boolean" && Object.keys(body).length === 1) {
    const data = await prisma.discountOffer.update({ where: { id: params.offerId }, data: { active: body.active } });
    return NextResponse.json({ data });
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const percentOff = body.percentOff === "" || body.percentOff == null ? null : Number(body.percentOff);
  const fixedPrice = body.fixedPrice === "" || body.fixedPrice == null ? null : Number(body.fixedPrice);
  const startsAt = new Date(body.startsAt);
  const endsAt = body.endsAt ? new Date(body.endsAt) : null;
  const targetCount = Number(!!body.certId) + Number(!!body.category) + Number(!!body.difficulty);
  if (!name || (percentOff == null && fixedPrice == null) || (percentOff != null && fixedPrice != null) || (percentOff != null && (!Number.isFinite(percentOff) || percentOff < 0 || percentOff > 100)) ||
      (fixedPrice != null && (!Number.isFinite(fixedPrice) || fixedPrice < 0)) || !Number.isFinite(startsAt.getTime()) ||
      (endsAt && (!Number.isFinite(endsAt.getTime()) || endsAt <= startsAt)) || targetCount > 1 ||
      (body.difficulty && !["BEGINNER", "INTERMEDIATE", "ADVANCED"].includes(body.difficulty))) {
    return NextResponse.json({ error: "Invalid offer values" }, { status: 400 });
  }
  const data = await prisma.discountOffer.update({ where: { id: params.offerId }, data: {
    name, certId: body.certId || null, category: body.category || null, difficulty: body.difficulty || null, percentOff, fixedPrice, startsAt, endsAt,
  } });
  return NextResponse.json({ data });
}
