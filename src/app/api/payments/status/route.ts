import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fulfillStripeCheckout } from "@/lib/payments/fulfill-checkout";
import { getStripeClient } from "@/lib/payments/stripe";
import { hasFullCourseAccess } from "@/lib/certifications/access";

export const dynamic = "force-dynamic";

// Success-page poller. Webhook is primary; this also fulfills paid Checkout
// sessions so course-payment enrollments/emails still complete if webhook lags.
export async function GET(req: NextRequest) {
  const auth = await getAuthSession();
  if (!auth?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sessionId = req.nextUrl.searchParams.get("session_id");
  if (!sessionId || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
    return NextResponse.json({ error: "Invalid session" }, { status: 400 });
  }

  try {
    const stripe = await getStripeClient();
    const checkout = await stripe.checkout.sessions.retrieve(sessionId);
    if (checkout.mode !== "payment" || checkout.metadata?.userId !== auth.user.id) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    let payment = await prisma.payment.findUnique({ where: { gatewayId: checkout.id } });

    if (
      payment &&
      checkout.payment_status === "paid" &&
      (payment.status === "PENDING" ||
        (payment.trainingId &&
          (payment.metadata as Record<string, unknown> | null)?.enrollmentEmailSent !== true))
    ) {
      try {
        await fulfillStripeCheckout(checkout);
        payment = await prisma.payment.findUnique({ where: { gatewayId: checkout.id } });
      } catch (error) {
        console.error("Success-page fulfill failed:", error);
      }
    }

    const expectedCents = payment ? Math.round(Number(payment.amount) * 100) : NaN;
    const amountOk =
      typeof checkout.amount_subtotal === "number"
        ? checkout.amount_subtotal === expectedCents
        : typeof checkout.amount_total === "number"
          ? checkout.amount_total === expectedCents
          : false;

    const belongsToPayment = payment?.gateway === "STRIPE" &&
      payment.userId === auth.user.id &&
      payment.certId === (checkout.metadata?.certId ?? null) &&
      payment.planId === (checkout.metadata?.planId ?? null) &&
      (payment.trainingId ?? null) === (checkout.metadata?.trainingId ?? null) &&
      payment.currency === "USD" &&
      checkout.currency === "usd" &&
      checkout.payment_status === "paid" &&
      amountOk;

    let unlocked = false;
    if (payment && belongsToPayment && payment.status === "COMPLETED") {
      if (payment.certId) unlocked = await hasFullCourseAccess(auth.user.id, payment.certId);
      if (payment.planId) unlocked = !!(await prisma.planEnrollment.findFirst({
        where: { userId: auth.user.id, planId: payment.planId, paymentId: payment.id, active: true },
        select: { id: true },
      }));
      if (payment.trainingId) unlocked = !!(await prisma.trainingEnrollment.findUnique({
        where: {
          userId_trainingId: { userId: auth.user.id, trainingId: payment.trainingId },
        },
        select: { id: true },
      }));
    }

    return NextResponse.json({ status: unlocked ? "paid" : "processing" });
  } catch (error) {
    console.error("Unable to check Stripe payment status:", error);
    return NextResponse.json({ status: "processing" });
  }
}
