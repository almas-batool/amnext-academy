// src/app/api/auth/forgot-password/route.ts
import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";
import { forgotPasswordSchema } from "@/lib/validators";
import { sendPasswordResetEmail } from "@/lib/services/email.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Email is required" },
        { status: 400 },
      );
    }

    const email = parsed.data.email.trim().toLowerCase();

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });

    if (user) {
      const token = nanoid(32);
      const expiry = new Date(Date.now() + 3_600_000); // 1 hour

      await prisma.user.update({
        where: { id: user.id },
        data: { resetToken: token, resetExpiry: expiry },
      });

      try {
        await sendPasswordResetEmail(user.email, user.name ?? "User", token);
      } catch (error) {
        console.error("[forgot-password] email send failed:", error);
        await prisma.user.update({
          where: { id: user.id },
          data: { resetToken: null, resetExpiry: null },
        });
        return NextResponse.json(
          {
            error:
              "We could not send the reset email right now. Please try again in a few minutes.",
          },
          { status: 502 },
        );
      }
    }

    // Always return success when no send was needed / succeeded — avoid email enumeration
    return NextResponse.json({
      message: "If that email is registered, a reset link has been sent.",
    });
  } catch (error) {
    console.error("[forgot-password]", error);
    return NextResponse.json(
      { error: "Unable to process password reset. Please try again." },
      { status: 500 },
    );
  }
}
