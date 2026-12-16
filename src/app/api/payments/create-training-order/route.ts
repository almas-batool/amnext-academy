import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import Stripe from "stripe";
import { resolveTrainingSlug } from "@/config/training-programs";
import { getAuthSession } from "@/lib/auth";
import {
  parseTrainingChargeAmount,
  roundUsd,
  trainingBalance,
} from "@/lib/payments/training-amount";
import { prisma } from "@/lib/prisma";
import { getPublishedTrainingBySlug } from "@/lib/trainings";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const slug =
      typeof body.slug === "string" ? resolveTrainingSlug(body.slug) : "";
    const trainingIdInput = typeof body.trainingId === "string" ? body.trainingId.trim() : "";
    if (!slug && !trainingIdInput) {
      return NextResponse.json({ error: "Training is required" }, { status: 400 });
    }

    const training = trainingIdInput
      ? await prisma.trainingProgram.findUnique({ where: { id: trainingIdInput } })
      : await getPublishedTrainingBySlug(slug);

    if (!training || training.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Training not available" }, { status: 404 });
    }

    const listPrice = roundUsd(Number(training.price));
    if (!Number.isFinite(listPrice) || listPrice < 0) {
      return NextResponse.json({ error: "This training has an invalid price." }, { status: 400 });
    }

    const existing = await prisma.trainingEnrollment.findUnique({
      where: {
        userId_trainingId: { userId: session.user.id, trainingId: training.id },
      },
      select: { id: true, paidAmount: true },
    });

    const paidSoFar = existing ? Number(existing.paidAmount) : 0;
    const balance = trainingBalance(listPrice, paidSoFar);

    if (balance.status === "PAID" || balance.status === "FREE") {
      if (existing || listPrice === 0) {
        if (!existing && listPrice === 0) {
          await prisma.trainingEnrollment.create({
            data: {
              userId: session.user.id,
              trainingId: training.id,
              paidAmount: 0,
            },
          });
          return NextResponse.json({ data: { unlocked: true, slug: training.slug } });
        }
        return NextResponse.json(
          { error: listPrice === 0 ? "Already enrolled" : "This training is already fully paid." },
          { status: 400 },
        );
      }
    }

    if (listPrice === 0) {
      await prisma.trainingEnrollment.create({
        data: {
          userId: session.user.id,
          trainingId: training.id,
          paidAmount: 0,
        },
      });
      return NextResponse.json({ data: { unlocked: true, slug: training.slug } });
    }

    const customAmount = parseTrainingChargeAmount(body.amount ?? body.actual);
    const chargeAmount = roundUsd(customAmount ?? balance.remaining);

    if (chargeAmount <= 0) {
      return NextResponse.json({ error: "Nothing left to pay for this training." }, { status: 400 });
    }
    if (chargeAmount > balance.remaining + 0.001) {
      return NextResponse.json(
        {
          error: `Charge exceeds remaining balance of $${balance.remaining.toFixed(2)}.`,
        },
        { status: 400 },
      );
    }

    const stripeAmount = chargeAmount;
    const isPartial = chargeAmount + 0.001 < balance.remaining || paidSoFar > 0;

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (
      !stripeSecretKey ||
      (!stripeSecretKey.startsWith("sk_test_") && !stripeSecretKey.startsWith("sk_live_"))
    ) {
      return NextResponse.json(
        { error: "Stripe checkout is not configured. Add a valid STRIPE_SECRET_KEY on the server." },
        { status: 503 },
      );
    }

    const amountCents = Math.round(stripeAmount * 100);
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      return NextResponse.json({ error: "This training has an invalid price." }, { status: 400 });
    }

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(req.url).origin).replace(
      /\/$/,
      "",
    );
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

    const payment = await prisma.payment.create({
      data: {
        userId: session.user.id,
        trainingId: training.id,
        gateway: "STRIPE",
        gatewayId: `pending_${nanoid(16)}`,
        amount: stripeAmount,
        currency: "USD",
        status: "PENDING",
        metadata: {
          listPrice,
          chargeAmount,
          walletApplied: 0,
          paidSoFar,
          remainingBefore: balance.remaining,
          slug: training.slug,
          partial: isPartial,
          enrollmentEmailSent: false,
        },
      },
    });

    try {
      const stripe = new Stripe(stripeSecretKey, {
        apiVersion: "2025-03-31.basil" as any,
        timeout: 20_000,
        maxNetworkRetries: 2,
      });

      const productName = isPartial
        ? `${training.title} (payment toward tuition)`
        : training.title;

      const sessionCheckout = await stripe.checkout.sessions.create({
        mode: "payment",
        managed_payments: { enabled: true },
        customer_email: session.user.email || undefined,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: amountCents,
              product_data: {
                name: productName,
                description: training.headline || undefined,
                tax_code: "txcd_10000000",
              },
            },
          },
        ],
        success_url: `${baseUrl.origin}/payments/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl.origin}/course-payment/?course=${encodeURIComponent(training.slug)}&actual=${listPrice}`,
        metadata: {
          userId: session.user.id,
          trainingId: training.id,
          listPrice: String(listPrice),
          chargeAmount: String(chargeAmount),
          partial: isPartial ? "1" : "0",
        },
        payment_intent_data: {
          metadata: {
            userId: session.user.id,
            trainingId: training.id,
          },
        },
      });

      await prisma.payment.update({
        where: { id: payment.id },
        data: { gatewayId: sessionCheckout.id },
      });

      return NextResponse.json({
        data: {
          checkoutUrl: sessionCheckout.url,
          stripeAmount,
        },
      });
    } catch (error) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      throw error;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Stripe error";
    console.error("Training Stripe checkout error:", message);
    return NextResponse.json(
      { error: "Unable to create checkout session. Verify the server Stripe configuration and try again." },
      { status: 500 },
    );
  }
}
