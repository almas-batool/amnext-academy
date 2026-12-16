import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import Stripe from "stripe";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activePlanForUser } from "@/lib/plans";
import { roundUsd } from "@/lib/payments/training-amount";
import {
  debitWalletTx,
  getWalletBalance,
  holdWalletTx,
  releaseWalletFromPayment,
  walletApplyAmount,
} from "@/lib/wallet";

export async function POST(req: NextRequest) {
  const session = await getAuthSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const slug = body.slug;
  const useWallet = Boolean(body.useWallet);
  if (typeof slug !== "string") return NextResponse.json({ error: "Plan not found" }, { status: 400 });

  const plan = await prisma.membershipPlan.findUnique({ where: { slug } });
  if (!plan || !plan.active) return NextResponse.json({ error: "Plan is unavailable" }, { status: 404 });
  const current = await activePlanForUser(session.user.id);
  if (current?.planId === plan.id) return NextResponse.json({ error: "This plan is already active" }, { status: 409 });

  const chargeAmount = roundUsd(Number(plan.price));
  if (!Number.isFinite(chargeAmount) || chargeAmount <= 0) {
    return NextResponse.json({ error: "Plan has an invalid price" }, { status: 400 });
  }

  const wallet = await getWalletBalance(session.user.id);
  const walletApplied = walletApplyAmount(wallet.available, chargeAmount, useWallet);
  const stripeAmount = roundUsd(chargeAmount - walletApplied);

  if (stripeAmount <= 0) {
    await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          userId: session.user.id,
          planId: plan.id,
          gateway: "WALLET",
          gatewayId: `wallet_${nanoid(16)}`,
          amount: chargeAmount,
          currency: "USD",
          status: "COMPLETED",
          metadata: {
            listPrice: chargeAmount,
            chargeAmount,
            walletApplied,
            walletHeld: false,
            walletReleased: true,
          },
        },
      });
      await debitWalletTx(tx, {
        userId: session.user.id,
        amount: walletApplied,
        paymentId: payment.id,
        note: `Wallet payment for ${plan.name} plan`,
      });
      await tx.planEnrollment.updateMany({
        where: { userId: session.user.id, active: true, planId: { not: plan.id } },
        data: { active: false },
      });
      await tx.planEnrollment.upsert({
        where: { userId_planId: { userId: session.user.id, planId: plan.id } },
        create: { userId: session.user.id, planId: plan.id, paymentId: payment.id, active: true },
        update: { paymentId: payment.id, active: true },
      });
    });
    return NextResponse.json({ data: { unlocked: true, walletApplied } });
  }

  const secret = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secret?.startsWith("sk_test_") && !secret?.startsWith("sk_live_")) {
    return NextResponse.json({ error: "Stripe checkout is not configured" }, { status: 503 });
  }
  let baseUrl: URL;
  try {
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(req.url).origin).replace(/\/$/, "");
    baseUrl = new URL(appUrl);
    if (!/^https?:$/.test(baseUrl.protocol)) throw new Error("Invalid protocol");
  } catch {
    return NextResponse.json({ error: "Invalid application URL" }, { status: 503 });
  }

  const payment = await prisma.$transaction(async (tx) => {
    const created = await tx.payment.create({
      data: {
        userId: session.user.id,
        planId: plan.id,
        gateway: "STRIPE",
        gatewayId: `pending_${nanoid(16)}`,
        amount: stripeAmount,
        currency: "USD",
        status: "PENDING",
        metadata: {
          listPrice: chargeAmount,
          chargeAmount,
          walletApplied,
          walletHeld: walletApplied > 0,
          walletReleased: false,
        },
      },
    });
    if (walletApplied > 0) {
      await holdWalletTx(tx, {
        userId: session.user.id,
        amount: walletApplied,
      });
    }
    return created;
  });

  try {
    const stripe = new Stripe(secret, { apiVersion: "2025-03-31.basil" as any, timeout: 20_000, maxNetworkRetries: 2 });
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      managed_payments: { enabled: true },
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(stripeAmount * 100),
          product_data: {
            name:
              walletApplied > 0
                ? `AMNEXT ACADEMY ${plan.name} Membership (after $${walletApplied.toFixed(2)} wallet)`
                : `AMNEXT ACADEMY ${plan.name} Membership`,
            tax_code: "txcd_10000000",
          },
        },
      }],
      success_url: `${baseUrl.origin}/payments/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl.origin}/payments/cancel?session_id={CHECKOUT_SESSION_ID}`,
      metadata: { userId: session.user.id, planId: plan.id },
    });
    await prisma.payment.update({
      where: { id: payment.id },
      data: { gatewayId: checkout.id },
    });
    return NextResponse.json({
      data: { checkoutUrl: checkout.url, walletApplied, stripeAmount },
    });
  } catch (error) {
    console.error("Plan checkout failed:", error);
    await releaseWalletFromPayment(payment.id).catch(() => null);
    return NextResponse.json({ error: "Unable to create Stripe Checkout session" }, { status: 500 });
  }
}
