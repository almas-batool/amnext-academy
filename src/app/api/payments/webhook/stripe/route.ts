import { NextRequest, NextResponse } from "next/server";
import {
  fulfillStripeCheckout,
  notifyTrainingCheckoutFailed,
  notifyTrainingPaymentIntentFailed,
  type FailedCheckoutSession,
} from "@/lib/payments/fulfill-checkout";
import { prisma } from "@/lib/prisma";
import { refundWalletFromPayment } from "@/lib/wallet";

export const runtime = "nodejs";

async function failCheckoutAndRefundWallet(
  session: FailedCheckoutSession,
  reason: "failed" | "expired",
) {
  if (session.metadata?.trainingId) {
    await notifyTrainingCheckoutFailed(session, reason);
    return;
  }
  const payment = await prisma.payment.findUnique({ where: { gatewayId: session.id } });
  if (!payment || payment.status === "COMPLETED") return;
  if (payment.status !== "FAILED") {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
  }
  await refundWalletFromPayment(payment.id);
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature") ?? "";

  let event: any;
  try {
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2025-03-31.basil" as any,
    });
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (error) {
    console.error("Stripe webhook signature verification failed:", error);
    return NextResponse.json({ error: "Webhook signature verification failed" }, { status: 400 });
  }

  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      await fulfillStripeCheckout(event.data.object);
    } else if (event.type === "checkout.session.async_payment_failed") {
      await failCheckoutAndRefundWallet(event.data.object, "failed");
    } else if (event.type === "checkout.session.expired") {
      await failCheckoutAndRefundWallet(event.data.object, "expired");
    } else if (event.type === "payment_intent.payment_failed") {
      await notifyTrainingPaymentIntentFailed(event.data.object);
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Stripe fulfillment failed:", error);
    return NextResponse.json({ error: "Payment fulfillment failed" }, { status: 500 });
  }
}
