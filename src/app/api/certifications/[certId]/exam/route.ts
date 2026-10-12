// src/app/api/certifications/[certId]/exam/route.ts
// GET the certification exam assessment for a course
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma }         from "@/lib/prisma";
import { hasFullCourseAccess } from "@/lib/certifications/access";

export async function GET(
  _req: NextRequest,
  { params }: { params: { certId: string } }
) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Must be enrolled
  if (!(await hasFullCourseAccess(session.user.id, params.certId)))
    return NextResponse.json({ error: "Course entitlement required" }, { status: 403 });

  const exam = await prisma.assessment.findFirst({
    where:   { certId: params.certId, type: "CERTIFICATION_EXAM" },
    include: { _count: { select: { questions: true } } },
  });

  return NextResponse.json({ data: exam });
}
