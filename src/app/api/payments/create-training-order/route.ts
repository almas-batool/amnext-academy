import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";
    const trainingIdInput = typeof body.trainingId === "string" ? body.trainingId.trim() : "";
    if (!slug && !trainingIdInput) {
      return NextResponse.json({ error: "Training is required" }, { status: 400 });
    }

    const training = trainingIdInput
      ? await prisma.trainingProgram.findUnique({ where: { id: trainingIdInput } })
      : await prisma.trainingProgram.findUnique({ where: { slug } });

    if (!training || training.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Training not available" }, { status: 404 });
    }

    const existing = await prisma.trainingEnrollment.findUnique({
      where: {
        userId_trainingId: { userId: session.user.id, trainingId: training.id },
      },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json({ error: "Already enrolled" }, { status: 400 });
    }

    const price = Number(training.price);
    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: "This training has an invalid price." }, { status: 400 });
    }

    // Free training — enroll immediately (no Stripe).
    if (price === 0) {
      await prisma.trainingEnrollment.create({
        data: {
          userId: session.user.id,
          trainingId: training.id,
          paidAmount: 0,
        },
      });
      return NextResponse.json({ data: { unlocked: true, slug: training.slug } });
    }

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

    const amount = Math.round(price * 100);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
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

    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2025-03-31.basil" as any,
      timeout: 20_000,
      maxNetworkRetries: 2,
    });

    const sessionCheckout = await stripe.checkout.sessions.create({
      mode: "payment",
      managed_payments: { enabled: true },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: amount,
            product_data: {
              name: training.title,
              description: training.headline || undefined,
              tax_code: "txcd_10000000",
            },
          },
        },
      ],
      success_url: `${baseUrl.origin}/payments/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl.origin}/training/${training.slug}`,
      metadata: {
        userId: session.user.id,
        trainingId: training.id,
      },
    });

    await prisma.payment.create({
      data: {
        userId: session.user.id,
        trainingId: training.id,
        gateway: "STRIPE",
        gatewayId: sessionCheckout.id,
        amount: training.price,
        currency: "USD",
        status: "PENDING",
        metadata: { listPrice: price, slug: training.slug },
      },
    });

    return NextResponse.json({ data: { checkoutUrl: sessionCheckout.url } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Stripe error";
    console.error("Training Stripe checkout error:", message);
    return NextResponse.json(
      { error: "Unable to create checkout session. Verify the server Stripe configuration and try again." },
      { status: 500 },
    );
  }
}
