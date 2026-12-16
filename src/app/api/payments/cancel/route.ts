import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { releaseWalletFromPayment } from "@/lib/wallet";

/** Release wallet hold when the buyer cancels Stripe Checkout. */
export async function POST(req: NextRequest) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const sessionId =
    typeof body.session_id === "string"
      ? body.session_id
      : typeof body.sessionId === "string"
        ? body.sessionId
        : "";

  if (!sessionId || !/^cs_(test|live)_/.test(sessionId)) {
    return NextResponse.json({ error: "Invalid session" }, { status: 400 });
  }

  const payment = await prisma.payment.findUnique({
    where: { gatewayId: sessionId },
  });
  if (!payment || payment.userId !== session.user.id) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }
  if (payment.status === "COMPLETED") {
    return NextResponse.json({ data: { released: 0, status: payment.status } });
  }

  const released = await releaseWalletFromPayment(payment.id);
  return NextResponse.json({
    data: { released, status: "FAILED" },
    message:
      released > 0
        ? `$${released.toFixed(2)} returned to your wallet.`
        : "Checkout canceled.",
  });
}
