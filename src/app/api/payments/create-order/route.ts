import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasFullCourseAccess } from "@/lib/certifications/access";
import { getCoursePrice } from "@/lib/discounts";
import { roundUsd } from "@/lib/payments/training-amount";
import {
  debitWalletTx,
  getWalletBalance,
  holdWalletTx,
  releaseWalletFromPayment,
  walletApplyAmount,
} from "@/lib/wallet";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const certId = body.certId;
    const useWallet = Boolean(body.useWallet);
    if (typeof certId !== "string" || !certId) {
      return NextResponse.json({ error: "Certification is required" }, { status: 400 });
    }

    const cert = await prisma.certification.findUnique({
      where: { id: certId },
    });

    if (!cert || cert.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: "Certification not available" },
        { status: 404 },
      );
    }

    if (await hasFullCourseAccess(session.user.id, certId)) {
      return NextResponse.json(
        { error: "Already enrolled" },
        { status: 400 },
      );
    }

    const pricing = await getCoursePrice(cert);
    if (pricing.price === 0 && pricing.offerId) {
      await prisma.enrollment.upsert({
        where: { userId_certId: { userId: session.user.id, certId } },
        create: { userId: session.user.id, certId, paidAmount: 0, offerId: pricing.offerId },
        update: { paidAmount: 0, offerId: pricing.offerId },
      });
      return NextResponse.json({ data: { unlocked: true } });
    }

    const chargeAmount = roundUsd(pricing.price);
    if (!Number.isFinite(chargeAmount) || chargeAmount <= 0) {
      return NextResponse.json(
        { error: "This course has an invalid price." },
        { status: 400 },
      );
    }

    const wallet = await getWalletBalance(session.user.id);
    const walletApplied = walletApplyAmount(wallet.available, chargeAmount, useWallet);
    const stripeAmount = roundUsd(chargeAmount - walletApplied);

    // Fully covered by wallet — capture + enroll immediately
    if (stripeAmount <= 0) {
      await prisma.$transaction(async (tx) => {
        const payment = await tx.payment.create({
          data: {
            userId: session.user.id,
            certId,
            gateway: "WALLET",
            gatewayId: `wallet_${nanoid(16)}`,
            amount: chargeAmount,
            currency: "USD",
            status: "COMPLETED",
            metadata: {
              listPrice: pricing.listPrice,
              offerId: pricing.offerId,
              chargeAmount,
              walletApplied,
              walletHeld: false,
              walletCaptured: true,
              walletReleased: true,
            },
          },
        });
        await debitWalletTx(tx, {
          userId: session.user.id,
          amount: walletApplied,
          paymentId: payment.id,
          note: `Wallet payment for ${cert.title}`,
        });
        await tx.enrollment.upsert({
          where: { userId_certId: { userId: session.user.id, certId } },
          create: {
            userId: session.user.id,
            certId,
            paidAmount: chargeAmount,
            offerId: pricing.offerId,
          },
          update: { paidAmount: chargeAmount, offerId: pricing.offerId },
        });
      });
      return NextResponse.json({ data: { unlocked: true, walletApplied } });
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeSecretKey || (!stripeSecretKey.startsWith("sk_test_") && !stripeSecretKey.startsWith("sk_live_"))) {
      return NextResponse.json(
        { error: "Stripe checkout is not configured. Add a valid STRIPE_SECRET_KEY on the server." },
        { status: 503 },
      );
    }

    const amountCents = Math.round(stripeAmount * 100);
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      return NextResponse.json(
        { error: "This course has an invalid price." },
        { status: 400 },
      );
    }

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(req.url).origin).replace(/\/$/, "");
    let baseUrl: URL;
    try {
      baseUrl = new URL(appUrl);
      if (!/^https?:$/.test(baseUrl.protocol)) throw new Error("Unsupported URL protocol");
    } catch {
      return NextResponse.json(
        { error: "Stripe checkout is not configured with a valid application URL." },
        { status: 503 },
      );
    }

    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          userId: session.user.id,
          certId,
          gateway: "STRIPE",
          gatewayId: `pending_${nanoid(16)}`,
          amount: stripeAmount,
          currency: "USD",
          status: "PENDING",
          metadata: {
            listPrice: pricing.listPrice,
            offerId: pricing.offerId,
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
      const stripe = new Stripe(stripeSecretKey, {
        apiVersion: "2025-03-31.basil" as any,
        timeout: 20_000,
        maxNetworkRetries: 2,
      });

      const productName =
        walletApplied > 0
          ? `${cert.title} (after $${walletApplied.toFixed(2)} wallet)`
          : cert.title;

      const sessionCheckout = await stripe.checkout.sessions.create({
        mode: "payment",
        managed_payments: { enabled: true },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: amountCents,
              product_data: {
                name: productName,
                description: cert.description ?? undefined,
                tax_code: "txcd_10000000",
              },
            },
          },
        ],
        success_url: `${baseUrl.origin}/payments/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl.origin}/payments/cancel?session_id={CHECKOUT_SESSION_ID}`,
        metadata: {
          userId: session.user.id,
          certId,
        },
      });

      await prisma.payment.update({
        where: { id: payment.id },
        data: { gatewayId: sessionCheckout.id },
      });

      return NextResponse.json({
        data: {
          checkoutUrl: sessionCheckout.url,
          walletApplied,
          stripeAmount,
        },
      });
    } catch (error) {
      await releaseWalletFromPayment(payment.id).catch(() => null);
      throw error;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Stripe error";
    console.error("Stripe checkout error:", message);
    if (message === "Insufficient wallet balance") {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Unable to create checkout session. Verify the server Stripe configuration and try again." },
      { status: 500 },
    );
  }
}
