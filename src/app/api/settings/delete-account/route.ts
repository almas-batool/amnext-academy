// POST /api/settings/delete-account — permanently delete the signed-in account
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  password: z.string().min(1, "Password is required"),
  confirm: z.literal("DELETE", {
    errorMap: () => ({ message: "Type DELETE to confirm" }),
  }),
});

export async function POST(req: NextRequest) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role === "ADMIN") {
    return NextResponse.json(
      { error: "Admin accounts cannot be self-deleted from settings." },
      { status: 403 },
    );
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const userId = session.user.id;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true, role: true },
  });

  if (!user?.passwordHash) {
    return NextResponse.json(
      { error: "Password verification is required to delete this account." },
      { status: 400 },
    );
  }

  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Password is incorrect" }, { status: 400 });
  }

  if (user.role === "INSTRUCTOR") {
    const owned = await prisma.certification.count({ where: { instructorId: userId } });
    if (owned > 0) {
      return NextResponse.json(
        {
          error:
            "Instructor accounts with published courses cannot self-delete. Contact support.",
        },
        { status: 400 },
      );
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Relations without onDelete: Cascade must go first
      await tx.examAttempt.deleteMany({ where: { userId } });
      await tx.certificate.deleteMany({ where: { userId } });
      await tx.enrollment.deleteMany({ where: { userId } });
      await tx.submission.deleteMany({ where: { userId } });
      await tx.postVote.deleteMany({ where: { userId } });
      await tx.communityReply.deleteMany({ where: { userId } });
      await tx.communityPost.deleteMany({ where: { userId } });
      await tx.aIChat.deleteMany({ where: { userId } });
      await tx.xPTransaction.deleteMany({ where: { userId } });
      await tx.auditLog.deleteMany({ where: { userId } });
      await tx.codeRunUsage.deleteMany({ where: { userId } });
      await tx.instructorSubmission.deleteMany({ where: { instructorId: userId } });
      await tx.discountOffer.deleteMany({ where: { createdById: userId } });

      // Plan enrollments reference Payment uniquely — remove enrollments then payments
      await tx.planEnrollment.deleteMany({ where: { userId } });
      await tx.trainingEnrollment.deleteMany({ where: { userId } });
      await tx.payment.deleteMany({ where: { userId } });

      await tx.user.delete({ where: { id: userId } });
    });
  } catch (error) {
    console.error("[delete-account]", error);
    return NextResponse.json(
      {
        error:
          "Unable to delete account because some related records could not be removed. Contact support.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({ message: "Account deleted" });
}
