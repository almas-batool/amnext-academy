import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { roundUsd } from "@/lib/payments/training-amount";
import {
  sendTrainingEnrollmentEmail,
  sendTrainingPaymentFailedEmail,
} from "@/lib/services/email.service";
import {
  captureWalletFromPayment,
  releaseWalletFromPayment,
} from "@/lib/wallet";

type CheckoutSession = Pick<
  Stripe.Checkout.Session,
  | "id"
  | "mode"
  | "payment_status"
  | "metadata"
  | "amount_subtotal"
  | "amount_total"
  | "currency"
  | "customer_email"
  | "customer_details"
>;

function amountsMatchCheckout(
  session: CheckoutSession,
  paymentAmountUsd: number,
) {
  const expected = Math.round(Number(paymentAmountUsd) * 100);
  if (!Number.isFinite(expected) || expected <= 0) return false;
  // Prefer subtotal; some Checkout / tax setups only populate total.
  if (typeof session.amount_subtotal === "number") {
    return session.amount_subtotal === expected;
  }
  if (typeof session.amount_total === "number") {
    return session.amount_total === expected;
  }
  return false;
}

async function sendTrainingEnrollmentMailOnce(opts: {
  paymentId: string;
  userId: string;
  trainingId: string;
  courseTitle: string;
  metadata: Record<string, unknown>;
  fallbackEmail?: string | null;
  fallbackName?: string | null;
}) {
  if (opts.metadata.enrollmentEmailSent === true) return;

  const buyer = await prisma.user.findUnique({
    where: { id: opts.userId },
    select: { email: true, name: true },
  });
  const to = buyer?.email?.trim() || opts.fallbackEmail?.trim() || null;
  if (!to) {
    console.error("[fulfill] training enrollment email: no recipient", opts.paymentId);
    return;
  }

  await sendTrainingEnrollmentEmail(
    to,
    buyer?.name || opts.fallbackName || "there",
    opts.courseTitle,
  );

  await prisma.payment.update({
    where: { id: opts.paymentId },
    data: {
      metadata: { ...opts.metadata, enrollmentEmailSent: true },
    },
  });
}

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
    !amountsMatchCheckout(session, Number(payment.amount))
  ) {
    console.error("[fulfill] payment validation failed", {
      sessionId: session.id,
      amount_subtotal: session.amount_subtotal,
      amount_total: session.amount_total,
      paymentAmount: Number(payment.amount),
      trainingId,
    });
    return false;
  }

  const paymentMeta = {
    ...((payment.metadata as Record<string, unknown> | null) ?? {}),
  };

  // Idempotent enroll; still send enrollment email if a prior attempt skipped it.
  if (payment.status === "COMPLETED") {
    if (trainingId && paymentMeta.enrollmentEmailSent !== true) {
      const training = await prisma.trainingProgram.findUnique({
        where: { id: trainingId },
        select: { title: true },
      });
      if (training) {
        try {
          await sendTrainingEnrollmentMailOnce({
            paymentId: payment.id,
            userId,
            trainingId,
            courseTitle: training.title,
            metadata: paymentMeta,
            fallbackEmail: session.customer_details?.email || session.customer_email,
            fallbackName: session.customer_details?.name,
          });
        } catch (err) {
          console.error("[fulfill] training enrollment email failed:", err);
        }
      }
    }
    return true;
  }

  if (trainingId) {
    const training = await prisma.trainingProgram.findUnique({
      where: { id: trainingId },
      select: { price: true, title: true },
    });
    const listPrice = roundUsd(
      Number(paymentMeta.listPrice ?? training?.price),
    );
    const walletApplied = roundUsd(Number(paymentMeta.walletApplied ?? 0));
    const stripePaid = roundUsd(Number(payment.amount));
    const chargeAmount = roundUsd(
      Number(paymentMeta.chargeAmount ?? stripePaid + walletApplied),
    );
    const catalogPrice = roundUsd(Number(training?.price));
    if (
      !training ||
      !Number.isFinite(listPrice) ||
      catalogPrice !== listPrice ||
      !Number.isFinite(chargeAmount) ||
      chargeAmount <= 0
    ) {
      console.error("[fulfill] training price validation failed", {
        listPrice,
        catalogPrice,
        chargeAmount,
        trainingId,
      });
      return false;
    }

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "COMPLETED" },
      });
      await captureWalletFromPayment(
        tx,
        payment.id,
        `Wallet credit toward ${training.title}`,
      );

      const existing = await tx.trainingEnrollment.findUnique({
        where: { userId_trainingId: { userId, trainingId } },
        select: { paidAmount: true },
      });
      const paidSoFar = existing ? Number(existing.paidAmount) : 0;
      // Cap at list price so concurrent installment links cannot over-credit.
      const nextPaid = Math.min(
        listPrice,
        roundUsd(paidSoFar + chargeAmount),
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

    // Always email on a successful course-payment / training checkout (once per payment).
    try {
      await sendTrainingEnrollmentMailOnce({
        paymentId: payment.id,
        userId,
        trainingId,
        courseTitle: training.title,
        metadata: paymentMeta,
        fallbackEmail: session.customer_details?.email || session.customer_email,
        fallbackName: session.customer_details?.name,
      });
    } catch (err) {
      console.error("[fulfill] training enrollment email failed:", err);
    }

    return true;
  }

  if (planId) {
    const plan = await prisma.membershipPlan.findUnique({ where: { id: planId }, select: { id: true } });
    const metadata = payment.metadata as {
      listPrice?: number | string;
      chargeAmount?: number | string;
      walletApplied?: number | string;
    } | null;
    const walletApplied = roundUsd(Number(metadata?.walletApplied ?? 0));
    const chargeAmount = roundUsd(
      Number(metadata?.chargeAmount ?? Number(payment.amount) + walletApplied),
    );
    const listPrice = roundUsd(Number(metadata?.listPrice ?? chargeAmount));
    if (!plan || listPrice !== chargeAmount) return false;
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({ where: { id: payment.id }, data: { status: "COMPLETED" } });
      await captureWalletFromPayment(tx, payment.id, "Wallet credit toward membership plan");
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
  const metadata = payment.metadata as {
    listPrice?: number | string;
    chargeAmount?: number | string;
    walletApplied?: number | string;
    offerId?: string | null;
  } | null;
  const walletApplied = roundUsd(Number(metadata?.walletApplied ?? 0));
  const chargeAmount = roundUsd(
    Number(metadata?.chargeAmount ?? Number(payment.amount) + walletApplied),
  );
  const originalPrice = roundUsd(Number(metadata?.listPrice ?? chargeAmount));
  if (!certification || roundUsd(Number(certification.price)) !== originalPrice) return false;

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "COMPLETED" },
    });
    await captureWalletFromPayment(tx, payment.id, "Wallet credit toward certification");
    await tx.enrollment.upsert({
      where: { userId_certId: { userId, certId } },
      create: {
        userId,
        certId,
        paidAmount: chargeAmount,
        offerId: metadata?.offerId ?? null,
      },
      update: {
        paidAmount: chargeAmount,
        offerId: metadata?.offerId ?? null,
      },
    });
  });

  return true;
}

export type FailedCheckoutSession = {
  id: string;
  metadata?: Stripe.Metadata | Record<string, string> | null;
  customer_email?: string | null;
  customer_details?: {
    email?: string | null;
    name?: string | null;
  } | null;
};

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

  try {
    await releaseWalletFromPayment(payment.id);
  } catch (err) {
    console.error("[fulfill] wallet refund failed:", err);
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
