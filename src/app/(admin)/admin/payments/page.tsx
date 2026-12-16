// ─────────────────────────────────────────────────────────────
//  src/app/(admin)/admin/payments/page.tsx
//  Admin view of all payment transactions (card vs wallet split).
// ─────────────────────────────────────────────────────────────
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { roundUsd } from "@/lib/payments/training-amount";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DollarSign, CheckCircle2, Clock, XCircle, RotateCcw, Wallet } from "lucide-react";

export const metadata = { title: "Payments" };
export const dynamic = "force-dynamic";

const statusConfig: Record<string, { variant: any; icon: any }> = {
  COMPLETED: { variant: "success", icon: CheckCircle2 },
  PENDING: { variant: "warning", icon: Clock },
  FAILED: { variant: "destructive", icon: XCircle },
  REFUNDED: { variant: "secondary", icon: RotateCcw },
};

function paymentBreakdown(p: {
  amount: unknown;
  gateway: string;
  status: string;
  metadata: unknown;
}) {
  const meta = (p.metadata as Record<string, unknown> | null) ?? {};
  const stripePaid = roundUsd(Number(p.amount) || 0);
  const walletApplied = roundUsd(Number(meta.walletApplied ?? 0));
  const chargeAmount = roundUsd(
    Number(
      meta.chargeAmount ??
        (p.gateway === "WALLET" ? walletApplied || stripePaid : stripePaid + walletApplied),
    ),
  );

  // Real money charged via Stripe (0 for fully wallet-paid)
  const cardPaid =
    p.gateway === "WALLET"
      ? 0
      : p.status === "COMPLETED" || p.status === "PENDING"
        ? stripePaid
        : stripePaid;

  const walletPaid =
    p.gateway === "WALLET"
      ? chargeAmount || walletApplied || stripePaid
      : walletApplied;

  return {
    chargeAmount: chargeAmount || roundUsd(cardPaid + walletPaid),
    cardPaid: roundUsd(cardPaid),
    walletPaid: roundUsd(walletPaid),
  };
}

export default async function AdminPaymentsPage() {
  const [payments, totals] = await Promise.all([
    prisma.payment.findMany({
      include: {
        user: { select: { name: true, email: true } },
        plan: { select: { name: true } },
        training: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.payment.groupBy({
      by: ["status"],
      _sum: { amount: true },
      _count: true,
    }),
  ]);

  const certIds = [...new Set(payments.map((p) => p.certId).filter((id): id is string => !!id))];
  const certs = await prisma.certification.findMany({
    where: { id: { in: certIds } },
    select: { id: true, title: true },
  });
  const certMap = new Map(certs.map((c) => [c.id, c.title]));

  const completedPayments = payments.filter((p) => p.status === "COMPLETED");
  const completedCard = completedPayments.reduce(
    (sum, p) => sum + paymentBreakdown(p).cardPaid,
    0,
  );
  const completedWallet = completedPayments.reduce(
    (sum, p) => sum + paymentBreakdown(p).walletPaid,
    0,
  );
  const completedTotal = roundUsd(completedCard + completedWallet);

  const completed = totals.find((t) => t.status === "COMPLETED");
  const pending = totals.find((t) => t.status === "PENDING");
  const refunded = totals.find((t) => t.status === "REFUNDED");

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Payments</h1>
        <p className="mt-1 text-muted-foreground">
          Certificate, plan, and training purchases — including how much was paid by card vs wallet /
          gift card credit.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <DollarSign className="mb-2 h-4 w-4 text-emerald-400" />
            <p className="text-2xl font-bold text-emerald-400">
              {formatCurrency(completedTotal)}
            </p>
            <p className="text-xs text-muted-foreground">
              Completed total ({completed?._count ?? completedPayments.length})
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <DollarSign className="mb-2 h-4 w-4 text-sky-400" />
            <p className="text-2xl font-bold text-sky-400">
              {formatCurrency(completedCard)}
            </p>
            <p className="text-xs text-muted-foreground">Paid by card (Stripe)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <Wallet className="mb-2 h-4 w-4 text-violet-400" />
            <p className="text-2xl font-bold text-violet-400">
              {formatCurrency(completedWallet)}
            </p>
            <p className="text-xs text-muted-foreground">Paid by wallet / gift card</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <Clock className="mb-2 h-4 w-4 text-amber-400" />
            <p className="text-2xl font-bold text-amber-400">{pending?._count ?? 0}</p>
            <p className="text-xs text-muted-foreground">
              Pending · {refunded?._count ?? 0} refunds
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="overflow-hidden overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[980px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">User</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Item</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Gateway</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Total</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Card</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Wallet</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => {
              const cfg = statusConfig[p.status] ?? statusConfig.PENDING;
              const Icon = cfg.icon;
              const split = paymentBreakdown(p);
              const itemLabel = p.training?.title
                ? `Training: ${p.training.title}`
                : p.plan?.name
                  ? `${p.plan.name} Plan`
                  : p.certId
                    ? `Certificate: ${certMap.get(p.certId) ?? "—"}`
                    : "—";

              return (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <p className="font-medium">{p.user.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground">{p.user.email}</p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{itemLabel}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-[10px]">
                      {p.gateway}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {formatCurrency(split.chargeAmount)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-sky-400">
                      {formatCurrency(split.cardPaid)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-violet-400">
                      {formatCurrency(split.walletPaid)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={cfg.variant} className="gap-1 text-[10px]">
                      <Icon className="h-3 w-3" /> {p.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {formatDate(p.createdAt)}
                  </td>
                </tr>
              );
            })}
            {payments.length === 0 && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-muted-foreground">
                  No payments yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
