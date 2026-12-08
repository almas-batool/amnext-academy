import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import {
  sendTrainingEnrollmentEmail,
  sendTrainingPaymentFailedEmail,
} from "@/lib/services/email.service";

type CheckoutSession = Pick<
  Stripe.Checkout.Session,
  "id" | "mode" | "payment_status" | "metadata" | "amount_subtotal" | "currency"
>;

export async function fulfillStripeCheckout(session: CheckoutSession) {
  const userId = session.metadata?.userId;
  const certId = session.metadata?.certId ?? null;
  const planId = session.metadata?.planId ?? null;
  const trainingId = session.metadata?.trainingId ?? null;
  if (
    session.mode !== "payment" ||
    session.payment_status !== "paid" ||
    !userId ||
    (!certId && !planId && !trainingId) ||
    session.currency !== "usd"
  ) return false;

  const payment = await prisma.payment.findUnique({
    where: { gatewayId: session.id },
  });
  if (!payment) throw new Error("Stripe Checkout payment record is not available yet");
  if (
    payment.gateway !== "STRIPE" ||
    payment.userId !== userId ||
    payment.currency !== "USD" ||
    payment.certId !== certId ||
    payment.planId !== planId ||
    (payment.trainingId ?? null) !== trainingId ||
    session.amount_subtotal !== Math.round(Number(payment.amount) * 100)
  ) return false;

  // Idempotent: webhook retries should not re-enroll or re-email.
  if (payment.status === "COMPLETED") return true;

  if (trainingId) {
    const training = await prisma.trainingProgram.findUnique({
      where: { id: trainingId },
      select: { price: true, title: true },
    });
    const metadata = payment.metadata as {
      listPrice?: number | string;
      chargeAmount?: number | string;
    } | null;
    const listPrice = Number(metadata?.listPrice ?? training?.price);
    const chargeAmount = Number(payment.amount);
    if (
      !training ||
      !Number.isFinite(listPrice) ||
      Number(training.price) !== listPrice ||
      !Number.isFinite(chargeAmount) ||
      chargeAmount <= 0
    ) {
      return false;
    }

    const existingBefore = await prisma.trainingEnrollment.findUnique({
      where: { userId_trainingId: { userId, trainingId } },
      select: { paidAmount: true },
    });
    const isFirstTrainingPayment = !existingBefore;

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "COMPLETED" },
      });

      const existing = await tx.trainingEnrollment.findUnique({
        where: { userId_trainingId: { userId, trainingId } },
        select: { paidAmount: true },
      });
      const paidSoFar = existing ? Number(existing.paidAmount) : 0;
      // Cap at list price so concurrent installment links cannot over-credit.
      const nextPaid = Math.min(
        listPrice,
        Math.round((paidSoFar + chargeAmount) * 100) / 100,
      );

      await tx.trainingEnrollment.upsert({
        where: { userId_trainingId: { userId, trainingId } },
        create: {
          userId,
          trainingId,
          paidAmount: nextPaid,
          paymentId: payment.id,
        },
        update: {
          paidAmount: nextPaid,
          paymentId: payment.id,
        },
      });
    });

    if (isFirstTrainingPayment) {
      const buyer = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true },
      });
      if (buyer?.email) {
        sendTrainingEnrollmentEmail(
          buyer.email,
          buyer.name ?? "there",
          training.title,
        ).catch((err) =>
          console.error("[fulfill] training enrollment email failed:", err),
        );
      }
    }

    return true;
  }

  if (planId) {
    const plan = await prisma.membershipPlan.findUnique({ where: { id: planId }, select: { id: true } });
    const metadata = payment.metadata as { listPrice?: number | string } | null;
    if (!plan || Number(metadata?.listPrice) !== Number(payment.amount)) return false;
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({ where: { id: payment.id }, data: { status: "COMPLETED" } });
      await tx.planEnrollment.updateMany({ where: { userId, active: true, planId: { not: planId } }, data: { active: false } });
      await tx.planEnrollment.upsert({
        where: { userId_planId: { userId, planId } },
        create: { userId, planId, paymentId: payment.id, active: true },
        update: { paymentId: payment.id, active: true },
      });
    });
    return true;
  }

  if (!certId) return false;

  const certification = await prisma.certification.findUnique({
    where: { id: certId },
    select: { price: true },
  });
  const metadata = payment.metadata as { listPrice?: number | string } | null;
  const originalPrice = Number(metadata?.listPrice ?? payment.amount);
  if (!certification || Number(certification.price) !== originalPrice) return false;

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "COMPLETED" },
    });
    await tx.enrollment.upsert({
      where: { userId_certId: { userId, certId } },
      create: { userId, certId, paidAmount: payment.amount },
      update: { paidAmount: payment.amount, offerId: null },
    });
  });

  return true;
}

type FailedCheckoutSession = Pick<
  Stripe.Checkout.Session,
  "id" | "metadata" | "customer_email" | "customer_details"
>;

async function sendFailedTrainingMail(opts: {
  userId: string;
  trainingId: string;
  reason: "failed" | "expired";
  fallbackEmail?: string | null;
  fallbackName?: string | null;
  alreadyEmailed?: boolean;
}) {
  if (opts.alreadyEmailed) return;

  const [buyer, training] = await Promise.all([
    prisma.user.findUnique({
      where: { id: opts.userId },
      select: { email: true, name: true },
    }),
    prisma.trainingProgram.findUnique({
      where: { id: opts.trainingId },
      select: { title: true },
    }),
  ]);

  if (!training) return;

  const to =
    buyer?.email?.trim() ||
    opts.fallbackEmail?.trim() ||
    null;
  if (!to) {
    console.error("[fulfill] training payment failed: no recipient email");
    return;
  }

  await sendTrainingPaymentFailedEmail(
    to,
    buyer?.name || opts.fallbackName || "there",
    training.title,
    opts.reason,
  );
}

/**
 * Marks a pending training payment as FAILED and emails the customer.
 * Used for async payment failures and expired Checkout sessions.
 */
export async function notifyTrainingCheckoutFailed(
  session: FailedCheckoutSession,
  reason: "failed" | "expired" = "failed",
) {
  const userId = session.metadata?.userId;
  const trainingId = session.metadata?.trainingId;
  if (!userId || !trainingId) return false;

  const payment = await prisma.payment.findUnique({
    where: { gatewayId: session.id },
  });
  if (!payment || payment.userId !== userId || payment.trainingId !== trainingId) {
    return false;
  }
  if (payment.status === "COMPLETED") return false;

  const alreadyFailed = payment.status === "FAILED";
  const meta = (payment.metadata as Record<string, unknown> | null) ?? {};
  const alreadyEmailed = meta.failureEmailSent === true;

  if (!alreadyFailed) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
  }

  if (alreadyEmailed) return true;

  const checkoutEmail =
    session.customer_details?.email || session.customer_email || null;

  try {
    await sendFailedTrainingMail({
      userId,
      trainingId,
      reason,
      fallbackEmail: checkoutEmail,
      fallbackName: session.customer_details?.name,
    });
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "FAILED",
        metadata: { ...meta, failureEmailSent: true, failureReason: reason },
      },
    });
  } catch (err) {
    console.error("[fulfill] training payment failed email:", err);
  }

  return true;
}

/** payment_intent.payment_failed for training checkouts. */
export async function notifyTrainingPaymentIntentFailed(intent: {
  id: string;
  metadata?: Stripe.Metadata | null;
  receipt_email?: string | null;
  last_payment_error?: { message?: string | null } | null;
}) {
  let userId = intent.metadata?.userId;
  let trainingId = intent.metadata?.trainingId;
  let checkoutEmail = intent.receipt_email ?? null;

  // Card declines inside Checkout often only emit payment_intent.payment_failed.
  // Resolve the Checkout Session so we can reuse the same payment row + emails.
  if (!userId || !trainingId) {
    try {
      const stripe = await (await import("@/lib/payments/stripe")).getStripeClient();
      const sessions = await stripe.checkout.sessions.list({
        payment_intent: intent.id,
        limit: 1,
      });
      const session = sessions.data[0];
      if (session) {
        return notifyTrainingCheckoutFailed(session, "failed");
      }
    } catch (err) {
      console.error("[fulfill] lookup checkout session for failed PI:", err);
    }
  }

  if (!userId || !trainingId) {
    console.error(
      "[fulfill] payment_intent.payment_failed missing training metadata",
      intent.id,
    );
    return false;
  }

  const payment = await prisma.payment.findFirst({
    where: {
      userId,
      trainingId,
      gateway: "STRIPE",
      status: { in: ["PENDING", "FAILED"] },
    },
    orderBy: { createdAt: "desc" },
  });
  if (!payment) return false;
  if (payment.status === "COMPLETED") return false;

  const meta = (payment.metadata as Record<string, unknown> | null) ?? {};
  if (meta.failureEmailSent === true) return true;

  if (payment.status !== "FAILED") {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
  }

  try {
    await sendFailedTrainingMail({
      userId,
      trainingId,
      reason: "failed",
      fallbackEmail: checkoutEmail,
    });
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "FAILED",
        metadata: { ...meta, failureEmailSent: true, failureReason: "failed" },
      },
    });
  } catch (err) {
    console.error("[fulfill] training PI failed email:", err);
  }

  return true;
}
