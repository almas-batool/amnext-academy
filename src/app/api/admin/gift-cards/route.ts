import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeGiftCode } from "@/lib/wallet";
import { roundUsd } from "@/lib/payments/training-amount";

export async function GET() {
  const session = await getAuthSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const cards = await prisma.giftCard.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json(
    {
      data: cards.map((c) => ({
        ...c,
        amount: Number(c.amount),
        active: Boolean(c.active),
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const session = await getAuthSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const amount = roundUsd(Number(body.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Amount must be greater than 0" }, { status: 400 });
    }

    const maxRedemptions = Math.max(1, Math.floor(Number(body.maxRedemptions) || 1));
    let code =
      typeof body.code === "string" && body.code.trim()
        ? normalizeGiftCode(body.code)
        : `AMNEXT-${nanoid(8).toUpperCase()}`;

    if (code.length < 4) {
      return NextResponse.json({ error: "Code is too short" }, { status: 400 });
    }

    let expiresAt: Date | null = null;
    if (typeof body.expiresAt === "string" && body.expiresAt.trim()) {
      const raw = body.expiresAt.trim();
      // Date-only (YYYY-MM-DD) → end of that calendar day (local)
      if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        const [y, m, d] = raw.split("-").map(Number);
        expiresAt = new Date(y, m - 1, d, 23, 59, 59, 999);
      } else {
        expiresAt = new Date(raw);
      }
      if (Number.isNaN(expiresAt.getTime())) {
        return NextResponse.json({ error: "Invalid expiry date" }, { status: 400 });
      }
    }

    const note = typeof body.note === "string" ? body.note.trim() || null : null;

    const card = await prisma.giftCard.create({
      data: {
        code,
        amount,
        maxRedemptions,
        expiresAt,
        note,
        createdById: session.user.id,
        active: true,
      },
    });

    return NextResponse.json(
      {
        data: { ...card, amount: Number(card.amount) },
        message: `Gift card ${card.code} created`,
      },
      { status: 201 },
    );
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "That gift card code already exists" }, { status: 409 });
    }
    console.error("[admin/gift-cards]", error);
    return NextResponse.json({ error: "Unable to create gift card" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getAuthSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) return NextResponse.json({ error: "Gift card id required" }, { status: 400 });
    if (typeof body.active !== "boolean") {
      return NextResponse.json({ error: "active must be true or false" }, { status: 400 });
    }

    const existing = await prisma.giftCard.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Gift card not found" }, { status: 404 });
    }

    const card = await prisma.giftCard.update({
      where: { id },
      data: { active: body.active },
    });

    return NextResponse.json(
      {
        data: {
          ...card,
          amount: Number(card.amount),
          active: Boolean(card.active),
        },
        message: body.active ? "Gift card enabled" : "Gift card disabled",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("[admin/gift-cards] PATCH", error);
    return NextResponse.json({ error: "Unable to update gift card" }, { status: 500 });
  }
}
