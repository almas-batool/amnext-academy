import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { roundUsd } from "@/lib/payments/training-amount";

export function normalizeGiftCode(code: string) {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

export async function getWalletBalance(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { walletBalance: true, walletHold: true },
  });
  const balance = roundUsd(Number(user?.walletBalance ?? 0));
  const hold = roundUsd(Number(user?.walletHold ?? 0));
  return {
    balance,
    hold,
    available: roundUsd(Math.max(0, balance - hold)),
  };
}

export async function debitWalletTx(
  tx: Prisma.TransactionClient,
  opts: {
    userId: string;
    amount: number;
    paymentId?: string | null;
    note?: string;
  },
) {
  const amount = roundUsd(opts.amount);
  if (amount <= 0) return 0;

  const user = await tx.user.findUnique({
    where: { id: opts.userId },
    select: { walletBalance: true, walletHold: true },
  });
  const balance = roundUsd(Number(user?.walletBalance ?? 0));
  const hold = roundUsd(Number(user?.walletHold ?? 0));
  const available = roundUsd(Math.max(0, balance - hold));
  if (available + 0.001 < amount) {
    throw new Error("Insufficient wallet balance");
  }
  const next = roundUsd(balance - amount);
  await tx.user.update({
    where: { id: opts.userId },
    data: { walletBalance: next },
  });
  await tx.walletTransaction.create({
    data: {
      userId: opts.userId,
      type: "PURCHASE_DEBIT",
      amount,
      balanceAfter: next,
      paymentId: opts.paymentId ?? null,
      note: opts.note ?? "Applied toward purchase",
    },
  });
  return amount;
}

export async function creditWalletTx(
  tx: Prisma.TransactionClient,
  opts: {
    userId: string;
    amount: number;
    type: "GIFT_CARD_CREDIT" | "PURCHASE_REFUND" | "ADMIN_ADJUST";
    giftCardId?: string | null;
    paymentId?: string | null;
    note?: string;
  },
) {
  const amount = roundUsd(opts.amount);
  if (amount <= 0) return 0;

  const user = await tx.user.findUnique({
    where: { id: opts.userId },
    select: { walletBalance: true },
  });
  const balance = roundUsd(Number(user?.walletBalance ?? 0));
  const next = roundUsd(balance + amount);
  await tx.user.update({
    where: { id: opts.userId },
    data: { walletBalance: next },
  });
  await tx.walletTransaction.create({
    data: {
      userId: opts.userId,
      type: opts.type,
      amount,
      balanceAfter: next,
      giftCardId: opts.giftCardId ?? null,
      paymentId: opts.paymentId ?? null,
      note: opts.note ?? null,
    },
  });
  return amount;
}

/** Reserve wallet funds for an open Stripe checkout (not spent yet). */
export async function holdWalletTx(
  tx: Prisma.TransactionClient,
  opts: { userId: string; amount: number },
) {
  const amount = roundUsd(opts.amount);
  if (amount <= 0) return 0;

  const user = await tx.user.findUnique({
    where: { id: opts.userId },
    select: { walletBalance: true, walletHold: true },
  });
  const balance = roundUsd(Number(user?.walletBalance ?? 0));
  const hold = roundUsd(Number(user?.walletHold ?? 0));
  const available = roundUsd(Math.max(0, balance - hold));
  if (available + 0.001 < amount) {
    throw new Error("Insufficient wallet balance");
  }
  await tx.user.update({
    where: { id: opts.userId },
    data: { walletHold: roundUsd(hold + amount) },
  });
  return amount;
}

/** Release a hold without spending (cancel / expire / failed checkout). */
export async function releaseWalletHoldTx(
  tx: Prisma.TransactionClient,
  opts: { userId: string; amount: number },
) {
  const amount = roundUsd(opts.amount);
  if (amount <= 0) return 0;
  const user = await tx.user.findUnique({
    where: { id: opts.userId },
    select: { walletHold: true },
  });
  const hold = roundUsd(Number(user?.walletHold ?? 0));
  await tx.user.update({
    where: { id: opts.userId },
    data: { walletHold: roundUsd(Math.max(0, hold - amount)) },
  });
  return amount;
}

/**
 * Convert a hold into a real spend when Stripe payment succeeds
 * (or when paying fully from wallet).
 */
export async function captureWalletHoldTx(
  tx: Prisma.TransactionClient,
  opts: {
    userId: string;
    amount: number;
    paymentId?: string | null;
    note?: string;
  },
) {
  const amount = roundUsd(opts.amount);
  if (amount <= 0) return 0;

  const user = await tx.user.findUnique({
    where: { id: opts.userId },
    select: { walletBalance: true, walletHold: true },
  });
  const balance = roundUsd(Number(user?.walletBalance ?? 0));
  const hold = roundUsd(Number(user?.walletHold ?? 0));
  if (balance + 0.001 < amount) {
    throw new Error("Insufficient wallet balance");
  }
  const nextBalance = roundUsd(balance - amount);
  const nextHold = roundUsd(Math.max(0, hold - amount));
  await tx.user.update({
    where: { id: opts.userId },
    data: { walletBalance: nextBalance, walletHold: nextHold },
  });
  await tx.walletTransaction.create({
    data: {
      userId: opts.userId,
      type: "PURCHASE_DEBIT",
      amount,
      balanceAfter: nextBalance,
      paymentId: opts.paymentId ?? null,
      note: opts.note ?? "Applied toward purchase",
    },
  });
  return amount;
}

export async function redeemGiftCard(userId: string, rawCode: string) {
  const code = normalizeGiftCode(rawCode);
  if (!code) throw new Error("Enter a gift card code");

  // Validate outside the write transaction so Neon pooler connections
  // are not held open across many round-trips (avoids "Transaction not found").
  const card = await prisma.giftCard.findUnique({ where: { code } });
  if (!card || !card.active) throw new Error("Invalid or inactive gift card code");
  if (card.expiresAt && card.expiresAt.getTime() < Date.now()) {
    throw new Error("This gift card has expired");
  }
  if (card.redemptionCount >= card.maxRedemptions) {
    throw new Error("This gift card has no redemptions left");
  }

  const already = await prisma.giftCardRedemption.findUnique({
    where: { giftCardId_userId: { giftCardId: card.id, userId } },
  });
  if (already) {
    throw new Error(
      "You already redeemed this gift card. Check Wallet for your balance (it is not the code that pays — the wallet balance does).",
    );
  }

  const amount = roundUsd(Number(card.amount));
  if (amount <= 0) throw new Error("Gift card has no value");

  try {
    // Batch transaction: one short DB round-trip sequence (Neon-pooler safe).
    const [, , user] = await prisma.$transaction([
      prisma.giftCardRedemption.create({
        data: { giftCardId: card.id, userId, amount },
      }),
      prisma.giftCard.update({
        where: { id: card.id },
        data: { redemptionCount: { increment: 1 } },
      }),
      prisma.user.update({
        where: { id: userId },
        data: { walletBalance: { increment: amount } },
        select: { walletBalance: true, walletHold: true },
      }),
    ]);

    const balance = roundUsd(Number(user.walletBalance));
    const hold = roundUsd(Number(user.walletHold ?? 0));

    await prisma.walletTransaction.create({
      data: {
        userId,
        type: "GIFT_CARD_CREDIT",
        amount,
        balanceAfter: balance,
        giftCardId: card.id,
        note: `Redeemed gift card ${code}`,
      },
    });

    return {
      credited: amount,
      balance,
      available: roundUsd(Math.max(0, balance - hold)),
      code,
    };
  } catch (error: unknown) {
    const prismaError = error as { code?: string; message?: string };
    if (prismaError?.code === "P2002") {
      throw new Error(
        "You already redeemed this gift card. Check Wallet for your balance (it is not the code that pays — the wallet balance does).",
      );
    }
    if (
      typeof prismaError?.message === "string" &&
      /Transaction not found|Transaction API error|P1001|P1017/i.test(prismaError.message)
    ) {
      throw new Error("Unable to redeem right now. Please try again in a moment.");
    }
    throw error instanceof Error ? error : new Error("Unable to redeem gift card");
  }
}

export function walletApplyAmount(available: number, chargeAmount: number, useWallet: boolean) {
  if (!useWallet) return 0;
  return roundUsd(Math.min(Math.max(0, available), Math.max(0, chargeAmount)));
}

/** Capture a held wallet amount when Stripe checkout succeeds. */
export async function captureWalletFromPayment(
  tx: Prisma.TransactionClient,
  paymentId: string,
  note?: string,
) {
  const payment = await tx.payment.findUnique({ where: { id: paymentId } });
  if (!payment) return 0;
  const meta = {
    ...((payment.metadata as Record<string, unknown> | null) ?? {}),
  };
  const applied = roundUsd(Number(meta.walletApplied ?? 0));
  if (applied <= 0 || meta.walletCaptured === true) return 0;

  // New model: funds were held at checkout create — spend them now
  if (meta.walletHeld === true) {
    await captureWalletHoldTx(tx, {
      userId: payment.userId,
      amount: applied,
      paymentId: payment.id,
      note: note ?? "Applied toward purchase",
    });
  }
  // Legacy model: already debited at create — nothing to capture

  await tx.payment.update({
    where: { id: payment.id },
    data: {
      metadata: {
        ...meta,
        walletCaptured: true,
        walletReleased: true,
      },
    },
  });
  return applied;
}

/** Release wallet hold/refund for a canceled, failed, or expired payment. */
export async function releaseWalletFromPayment(paymentId: string) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!payment || payment.status === "COMPLETED") return 0;

    const meta = {
      ...((payment.metadata as Record<string, unknown> | null) ?? {}),
    };
    const applied = roundUsd(Number(meta.walletApplied ?? 0));
    if (applied <= 0 || meta.walletReleased === true) return 0;

    // New model: funds were only held
    if (meta.walletHeld === true) {
      await releaseWalletHoldTx(tx, { userId: payment.userId, amount: applied });
    } else if (meta.walletRefunded !== true) {
      // Legacy model: funds were debited at checkout create — credit back once
      await creditWalletTx(tx, {
        userId: payment.userId,
        amount: applied,
        type: "PURCHASE_REFUND",
        paymentId: payment.id,
        note: "Returned wallet credit after canceled/failed checkout",
      });
    }

    if (payment.status !== "FAILED") {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          metadata: {
            ...meta,
            walletReleased: true,
            walletRefunded: true,
          },
        },
      });
    } else {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          metadata: {
            ...meta,
            walletReleased: true,
            walletRefunded: true,
          },
        },
      });
    }

    return applied;
  });
}

/** @deprecated use releaseWalletFromPayment */
export const refundWalletFromPayment = releaseWalletFromPayment;

/** Release any open wallet holds on pending checkouts for this user. */
export async function releasePendingWalletHoldsForUser(userId: string) {
  const pending = await prisma.payment.findMany({
    where: {
      userId,
      status: "PENDING",
    },
    select: { id: true, metadata: true },
  });

  let released = 0;
  for (const payment of pending) {
    const meta = (payment.metadata as Record<string, unknown> | null) ?? {};
    const applied = roundUsd(Number(meta.walletApplied ?? 0));
    if (applied <= 0 || meta.walletReleased === true) continue;
    released += await releaseWalletFromPayment(payment.id);
  }
  return released;
}
