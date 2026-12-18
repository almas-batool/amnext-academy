// ─────────────────────────────────────────────────────────────
//  src/app/(dashboard)/billing/page.tsx
//  Student billing: plan status, purchase history, cancel membership.
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Receipt,
  RotateCcw,
  Wallet,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency, formatDate } from "@/lib/utils";

type PlanRow = {
  id: string;
  active: boolean;
  enrolledAt: string;
  plan: {
    id: string;
    name: string;
    slug: string;
    price: number;
    currency: string;
    monthlyCodingSessions: number;
    mentorshipSessions: number;
    courseDifficulties: string[];
  };
};

type HistoryRow = {
  id: string;
  title: string;
  type: string;
  status: string;
  gateway: string;
  amount: number;
  walletApplied: number;
  currency: string;
  createdAt: string;
  orderId: string | null;
};

type BillingData = {
  wallet: { balance: number; hold: number; available: number };
  plans: PlanRow[];
  trainings: Array<{
    id: string;
    enrolledAt: string;
    paidAmount: number;
    training: { title: string; slug: string; price: number; currency: string };
  }>;
  history: HistoryRow[];
};

const statusIcon: Record<string, typeof CheckCircle2> = {
  COMPLETED: CheckCircle2,
  PENDING: Clock,
  FAILED: XCircle,
  REFUNDED: RotateCcw,
};

export default function BillingPage() {
  const { toast } = useToast();
  const [data, setData] = useState<BillingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/billing");
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Unable to load billing");
    setData(json.data);
  }

  useEffect(() => {
    load()
      .catch((e) =>
        toast({
          title: "Billing error",
          description: e instanceof Error ? e.message : "Try again",
          variant: "destructive",
        }),
      )
      .finally(() => setLoading(false));
  }, [toast]);

  async function cancelPlan(planEnrollmentId: string, name: string) {
    if (!confirm(`Cancel ${name} membership? You can re-subscribe later from Plans & Pricing.`)) {
      return;
    }
    setCancellingId(planEnrollmentId);
    try {
      const res = await fetch("/api/billing/cancel-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planEnrollmentId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Cancel failed");
      toast({ title: "Membership cancelled", description: json.message });
      await load();
    } catch (err) {
      toast({
        title: "Could not cancel",
        description: err instanceof Error ? err.message : "Try again",
        variant: "destructive",
      });
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading billing…
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl py-16 text-center">
        <p className="text-muted-foreground">Unable to load billing details.</p>
        <Button className="mt-4" variant="outline" onClick={() => location.reload()}>
          Retry
        </Button>
      </div>
    );
  }

  const activePlans = data.plans.filter((p) => p.active);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Billing & purchases</h1>
        <p className="mt-1 text-muted-foreground">
          Plan status, receipts, and membership controls.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <Wallet className="mb-2 h-4 w-4 text-emerald-400" />
            <p className="text-2xl font-bold text-emerald-400">
              {formatCurrency(data.wallet.available, "USD")}
            </p>
            <p className="text-xs text-muted-foreground">Wallet available</p>
            <Button asChild variant="link" className="mt-1 h-auto px-0 text-xs">
              <Link href="/wallet">Manage wallet</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <CreditCard className="mb-2 h-4 w-4 text-primary" />
            <p className="text-2xl font-bold">{activePlans.length}</p>
            <p className="text-xs text-muted-foreground">Active memberships</p>
            <Button asChild variant="link" className="mt-1 h-auto px-0 text-xs">
              <Link href="/pricing">Browse plans</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <Receipt className="mb-2 h-4 w-4 text-amber-400" />
            <p className="text-2xl font-bold">{data.history.length}</p>
            <p className="text-xs text-muted-foreground">Purchase records</p>
            <Button asChild variant="link" className="mt-1 h-auto px-0 text-xs">
              <Link href="/refunds">Refund policy</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Membership plans</CardTitle>
          <CardDescription>
            Cancel stops future coding/plan benefits on this account. Past payments stay in history.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.plans.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No membership yet.{" "}
              <Link href="/pricing" className="text-primary hover:underline">
                View plans
              </Link>
            </p>
          ) : (
            data.plans.map((pe) => (
              <div
                key={pe.id}
                className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{pe.plan.name}</p>
                    <Badge variant={pe.active ? "success" : "secondary"}>
                      {pe.active ? "Active" : "Cancelled"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatCurrency(pe.plan.price, pe.plan.currency)} · enrolled{" "}
                    {formatDate(pe.enrolledAt)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {pe.plan.monthlyCodingSessions} coding sessions / month
                    {pe.plan.mentorshipSessions
                      ? ` · ${pe.plan.mentorshipSessions} mentorship`
                      : ""}
                  </p>
                </div>
                {pe.active ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={cancellingId === pe.id}
                    onClick={() => cancelPlan(pe.id, pe.plan.name)}
                    className="gap-1.5"
                  >
                    {cancellingId === pe.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : null}
                    Cancel membership
                  </Button>
                ) : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {data.trainings.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Training enrollments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.trainings.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3 text-sm"
              >
                <div>
                  <Link
                    href={`/trainings/${t.training.slug}`}
                    className="font-medium hover:text-primary"
                  >
                    {t.training.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    Enrolled {formatDate(t.enrolledAt)}
                  </p>
                </div>
                <span className="font-medium">
                  {formatCurrency(t.paidAmount, t.training.currency)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Purchase history</CardTitle>
          <CardDescription>Card charges and wallet-applied payments.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {data.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No purchases yet.</p>
          ) : (
            data.history.map((row) => {
              const Icon = statusIcon[row.status] ?? Clock;
              return (
                <div
                  key={row.id}
                  className="rounded-lg border border-border px-4 py-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{row.title}</p>
                      <p className="text-xs capitalize text-muted-foreground">
                        {row.type} · {row.gateway.toLowerCase()} · {formatDate(row.createdAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        {formatCurrency(row.amount + row.walletApplied, row.currency)}
                      </p>
                      <div className="mt-1 flex items-center justify-end gap-1.5 text-xs">
                        <Icon className="h-3.5 w-3.5" />
                        <Badge
                          variant={
                            row.status === "COMPLETED"
                              ? "success"
                              : row.status === "PENDING"
                                ? "warning"
                                : row.status === "FAILED"
                                  ? "destructive"
                                  : "secondary"
                          }
                          className="text-[10px]"
                        >
                          {row.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  {(row.amount > 0 || row.walletApplied > 0) && (
                    <>
                      <Separator className="my-2" />
                      <p className="text-xs text-muted-foreground">
                        Card {formatCurrency(row.amount, row.currency)}
                        {row.walletApplied > 0
                          ? ` · Wallet ${formatCurrency(row.walletApplied, row.currency)}`
                          : ""}
                        {row.orderId ? ` · Order ${row.orderId}` : ""}
                      </p>
                    </>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
