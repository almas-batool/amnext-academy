// ─────────────────────────────────────────────────────────────
//  src/app/api/certifications/[certId]/enroll/route.ts
//  POST — enroll (free) or return payment intent (paid)
//  GET  — check enrollment status
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma }         from "@/lib/prisma";
import { hasFullCourseAccess } from "@/lib/certifications/access";
import { getCoursePrice } from "@/lib/discounts";

export async function GET(
  _req: NextRequest,
  { params }: { params: { certId: string } }
) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_certId: { userId: session.user.id, certId: params.certId } },
  });

  return NextResponse.json({ data: enrollment });
}

export async function POST(
  _req: NextRequest,
  { params }: { params: { certId: string } }
) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cert = await prisma.certification.findUnique({
    where: { id: params.certId },
  });
  if (!cert || cert.status !== "PUBLISHED")
    return NextResponse.json({ error: "Certification not available" }, { status: 404 });

  const existing = await prisma.enrollment.findUnique({
    where: { userId_certId: { userId: session.user.id, certId: params.certId } },
  });

  const pricing = await getCoursePrice(cert);

  // Free enrollment
  if (pricing.price === 0) {
    if (existing)
      return NextResponse.json({ data: existing, message: "Already enrolled" });

    const enrollment = await prisma.enrollment.create({
      data: {
        userId:     session.user.id,
        certId:     params.certId,
        paidAmount: 0,
        offerId: pricing.offerId,
      },
    });
    return NextResponse.json({ data: enrollment }, { status: 201 });
  }

  if (await hasFullCourseAccess(session.user.id, params.certId))
    return NextResponse.json({ data: existing, message: "Already enrolled" });

  // Paid — client should call /api/payments/create-order next
  return NextResponse.json({
    requiresPayment: true,
    price:    pricing.price,
    listPrice: pricing.listPrice,
    currency: "USD",
    certId:   cert.id,
    title:    cert.title,
  });
}
