import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activePlanForUser } from "@/lib/plans";

export async function POST(req: NextRequest) {
  const session = await getAuthSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { slug } = await req.json();
  if (typeof slug !== "string") return NextResponse.json({ error: "Plan not found" }, { status: 400 });

  const plan = await prisma.membershipPlan.findUnique({ where: { slug } });
  if (!plan || !plan.active) return NextResponse.json({ error: "Plan is unavailable" }, { status: 404 });
  const current = await activePlanForUser(session.user.id);
  if (current?.planId === plan.id) return NextResponse.json({ error: "This plan is already active" }, { status: 409 });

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

  try {
    const stripe = new Stripe(secret, { apiVersion: "2025-03-31.basil" as any, timeout: 20_000, maxNetworkRetries: 2 });
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      managed_payments: { enabled: true },
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(Number(plan.price) * 100),
          product_data: { name: `AMNEXT ACADEMY ${plan.name} Membership`, tax_code: "txcd_10000000" },
        },
      }],
      success_url: `${baseUrl.origin}/payments/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl.origin}/pricing`,
      metadata: { userId: session.user.id, planId: plan.id },
    });
    await prisma.payment.create({
      data: {
        userId: session.user.id,
        planId: plan.id,
        gateway: "STRIPE",
        gatewayId: checkout.id,
        amount: plan.price,
        currency: "USD",
        status: "PENDING",
        metadata: { listPrice: Number(plan.price) },
      },
    });
    return NextResponse.json({ data: { checkoutUrl: checkout.url } });
  } catch (error) {
    console.error("Plan checkout failed:", error);
    return NextResponse.json({ error: "Unable to create Stripe Checkout session" }, { status: 500 });
  }
}
