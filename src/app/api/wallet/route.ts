import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { roundUsd } from "@/lib/payments/training-amount";
import { releasePendingWalletHoldsForUser } from "@/lib/wallet";

export async function GET() {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Free any stuck holds from abandoned Stripe checkouts (and refund legacy debit-at-create)
    await releasePendingWalletHoldsForUser(session.user.id).catch((err) => {
      console.error("[wallet] release pending holds:", err);
    });

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        walletBalance: true,
        walletHold: true,
        walletTransactions: {
          orderBy: { createdAt: "desc" },
          take: 30,
          select: {
            id: true,
            type: true,
            amount: true,
            balanceAfter: true,
            note: true,
            createdAt: true,
          },
        },
      },
    });

    const balance = roundUsd(Number(user?.walletBalance ?? 0));
    const hold = roundUsd(Number(user?.walletHold ?? 0));
    const available = roundUsd(Math.max(0, balance - hold));

    return NextResponse.json({
      data: {
        balance,
        hold,
        available,
        transactions: (user?.walletTransactions ?? []).map((t) => ({
          ...t,
          amount: Number(t.amount),
          balanceAfter: Number(t.balanceAfter),
        })),
      },
    });
  } catch (error) {
    console.error("[wallet]", error);
    const message =
      error instanceof Error && /walletBalance|walletHold|GiftCard|WalletTransaction/i.test(error.message)
        ? "Wallet tables are not ready yet. Run npx prisma db push, then restart the server."
        : "Unable to load wallet";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
