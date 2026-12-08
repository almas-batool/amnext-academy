// ─────────────────────────────────────────────────────────────
//  src/app/(auth)/verify-email/page.tsx
//  Landing for email verification links from Resend.
// ─────────────────────────────────────────────────────────────

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

type Props = {
  searchParams: { token?: string };
};

export default async function VerifyEmailPage({ searchParams }: Props) {
  const token = searchParams.token?.trim();

  if (!token) {
    redirect("/login?error=missing_token");
  }

  const user = await prisma.user.findFirst({ where: { verifyToken: token } });

  if (!user) {
    redirect("/login?error=invalid_verify");
  }

  if (!user.emailVerified) {
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true, verifyToken: null },
    });
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { verifyToken: null },
    });
  }

  redirect("/login?verified=1");
}
