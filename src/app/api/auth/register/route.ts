// ─────────────────────────────────────────────────────────────
//  src/app/api/auth/register/route.ts
//  POST /api/auth/register – create account + send verify email
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import { sendVerificationEmail } from "@/lib/services/email.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 },
      );
    }

    const { email, password, name, role } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const verifyToken = nanoid(32);

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: role as any,
        verifyToken,
        emailVerified: false,
        profile: {
          create: {
            xp: 0,
            level: 1,
            streak: 0,
          },
        },
      },
    });

    try {
      await sendVerificationEmail(email, name, verifyToken);
    } catch (error) {
      console.error("[register] verification email failed:", error);
      await prisma.user.delete({ where: { id: user.id } });
      return NextResponse.json(
        {
          error:
            "Could not send verification email. Please try again in a moment.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        message:
          "Account created. Check your email for a verification link before signing in.",
      },
      {
        status: 201,
      },
    );
  } catch (err) {
    console.error("[register]", err);

    const message =
      typeof err === "object" &&
      err !== null &&
      "name" in err &&
      (err as { name?: string }).name === "PrismaClientInitializationError"
        ? "Database is unreachable right now. Check your Neon project is active, then try again."
        : "Internal server error";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
