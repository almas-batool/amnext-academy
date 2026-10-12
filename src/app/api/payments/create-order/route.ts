import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasFullCourseAccess } from "@/lib/certifications/access";
import { getCoursePrice } from "@/lib/discounts";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { certId } = await req.json();
    if (typeof certId !== "string" || !certId) {
      return NextResponse.json({ error: "Certification is required" }, { status: 400 });
    }

    const cert = await prisma.certification.findUnique({
      where: { id: certId },
    });

    if (!cert || cert.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: "Certification not available" },
        { status: 404 }
      );
    }

    if (await hasFullCourseAccess(session.user.id, certId)) {
      return NextResponse.json(
        { error: "Already enrolled" },
        { status: 400 }
      );
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeSecretKey || (!stripeSecretKey.startsWith("sk_test_") && !stripeSecretKey.startsWith("sk_live_"))) {
      console.error("Stripe checkout is not configured with a valid server secret key.");
      return NextResponse.json(
        { error: "Stripe checkout is not configured. Add a valid STRIPE_SECRET_KEY on the server." },
        { status: 503 },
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

    const amount = Math.round(pricing.price * 100);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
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
      console.error("Stripe checkout has an invalid NEXT_PUBLIC_APP_URL.");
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
              name: cert.title,
              description: cert.description ?? undefined,
              // Managed Payments requires a tax code for digitally delivered courses.
              tax_code: "txcd_10000000",
            },
          },
        },
      ],

      success_url:
        `${baseUrl.origin}/payments/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url:
        `${baseUrl.origin}/certifications/${cert.id}`,

      metadata: {
        userId: session.user.id,
        certId,
      },
    });

    await prisma.payment.create({
      data: {
        userId: session.user.id,
        certId,
        gateway: "STRIPE",
        gatewayId: sessionCheckout.id,
        amount: pricing.price,
        currency: "USD",
        status: "PENDING",
        metadata: { listPrice: pricing.listPrice, offerId: pricing.offerId },
      },
    });

    return NextResponse.json({
      data: {
        checkoutUrl: sessionCheckout.url,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Stripe error";
    console.error("Stripe checkout error:", message);

    return NextResponse.json(
      { error: "Unable to create checkout session. Verify the server Stripe configuration and try again." },
      { status: 500 }
    );
  }
}
