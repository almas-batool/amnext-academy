import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function adminId() {
  try { return (await requireAuth(["ADMIN"])).id; } catch { return null; }
}

export async function GET() {
  if (!await adminId()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const [offers, courses] = await Promise.all([
    prisma.discountOffer.findMany({ include: { certification: { select: { title: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.certification.findMany({ where: { status: "PUBLISHED" }, select: { id: true, title: true, category: true }, orderBy: { title: "asc" } }),
  ]);
  return NextResponse.json({ data: offers, courses, categories: [...new Set(courses.map((course) => course.category))] });
}

export async function POST(req: NextRequest) {
  const createdById = await adminId();
  if (!createdById) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const percentOff = body.percentOff === "" || body.percentOff == null ? null : Number(body.percentOff);
  const fixedPrice = body.fixedPrice === "" || body.fixedPrice == null ? null : Number(body.fixedPrice);
  const startsAt = new Date(body.startsAt);
  const endsAt = body.endsAt ? new Date(body.endsAt) : null;
  const targetCount = Number(!!body.certId) + Number(!!body.category) + Number(!!body.difficulty);
  if (!name || (percentOff == null && fixedPrice == null) ||
      (percentOff != null && (!Number.isFinite(percentOff) || percentOff < 0 || percentOff > 100)) ||
      (fixedPrice != null && (!Number.isFinite(fixedPrice) || fixedPrice < 0)) ||
      (percentOff != null && fixedPrice != null) || !Number.isFinite(startsAt.getTime()) || (endsAt && (!Number.isFinite(endsAt.getTime()) || endsAt <= startsAt)) ||
      targetCount > 1 || (body.difficulty && !["BEGINNER", "INTERMEDIATE", "ADVANCED"].includes(body.difficulty))) {
    return NextResponse.json({ error: "Provide a valid offer target, discount, and date range" }, { status: 400 });
  }
  const data = await prisma.discountOffer.create({
    data: { name, certId: body.certId || null, category: body.category || null, difficulty: body.difficulty || null, percentOff, fixedPrice, startsAt, endsAt, active: body.active !== false, createdById },
  });
  return NextResponse.json({ data }, { status: 201 });
}
