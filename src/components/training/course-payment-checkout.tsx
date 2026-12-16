"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { roundUsd } from "@/lib/payments/training-amount";
import { formatCurrency } from "@/lib/utils";

const FEATURES = [
  "Hands-on-Practice",
  "Certificate of Training Completion",
  "1-on-1 Mentorship included(selected batches)",
];

type CoursePaymentCheckoutProps = {
  slug: string;
  displayName: string;
  listPrice: number;
  paidSoFar?: number;
  currency?: string;
  isLoggedIn: boolean;
  fullyPaid: boolean;
};

export function CoursePaymentCheckout({
  slug,
  displayName,
  listPrice,
  paidSoFar = 0,
  currency = "USD",
  isLoggedIn,
  fullyPaid,
}: CoursePaymentCheckoutProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [amountText, setAmountText] = useState("");
  const [loading, setLoading] = useState(false);

  const remainingBefore = roundUsd(Math.max(0, listPrice - paidSoFar));
  const entered = useMemo(() => {
    const value = Number(amountText);
    if (!Number.isFinite(value) || value <= 0) return 0;
    return roundUsd(value);
  }, [amountText]);

  const initialPrice = entered;
  const balanceAfter = entered > 0 ? roundUsd(Math.max(0, remainingBefore - entered)) : 0;

  async function handlePay() {
    if (!isLoggedIn) {
      const callback = `/course-payment/?course=${encodeURIComponent(slug)}&actual=${listPrice}`;
      router.push(`/login?callbackUrl=${encodeURIComponent(callback)}`);
      return;
    }
    if (fullyPaid || loading) return;
    if (entered <= 0) {
      toast({
        title: "Enter an amount",
        description: "Type how much you want to pay now.",
        variant: "destructive",
      });
      return;
    }
    if (entered > remainingBefore + 0.001) {
      toast({
        title: "Amount too high",
        description: `You can pay up to ${formatCurrency(remainingBefore, currency)}.`,
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/payments/create-training-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, amount: entered }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Payment error",
          description: json.error || "Unable to start payment",
          variant: "destructive",
        });
        return;
      }
      if (json.data?.unlocked) {
        toast({
          title: "Enrolled",
          description: "You are enrolled in this training.",
        });
        router.refresh();
        return;
      }
      const checkoutUrl = json.data?.checkoutUrl;
      if (!checkoutUrl) throw new Error("Missing checkout URL");
      window.location.href = checkoutUrl;
    } catch (error) {
      console.error(error);
      toast({
        title: "Something went wrong",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  if (fullyPaid) {
    return (
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-xl shadow-violet-950/10">
        <BrandLogo size={44} className="mx-auto" />
        <p className="mt-4 text-sm font-medium text-emerald-500">Already fully paid</p>
        <h1 className="mt-2 text-xl font-bold tracking-tight">{displayName}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          No further payment is due for this training.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl shadow-violet-950/10 sm:p-8">
      <div className="flex flex-col items-center gap-3">
        <BrandLogo size={44} />
        <Badge variant="secondary" className="uppercase tracking-[0.14em]">
          Course Enrollment
        </Badge>
      </div>

      <h1 className="mt-5 text-center text-xl font-bold tracking-tight sm:text-2xl">
        {displayName}
      </h1>

      <ul className="mt-5 space-y-2.5">
        {FEATURES.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-sm text-foreground">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 space-y-2.5 rounded-lg border border-border bg-muted/40 px-4 py-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Original Tuition Fee:</span>
          <span className="font-medium">{formatCurrency(listPrice, currency)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Initial Price:</span>
          <span className="font-semibold text-emerald-500">
            {formatCurrency(initialPrice, currency)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Balance(To be Paid):</span>
          <span className="font-semibold text-primary">
            {formatCurrency(balanceAfter, currency)}
          </span>
        </div>
        {paidSoFar > 0 ? (
          <p className="border-t border-border pt-2 text-xs text-muted-foreground">
            Already paid: {formatCurrency(paidSoFar, currency)} · Remaining before this payment:{" "}
            {formatCurrency(remainingBefore, currency)}
          </p>
        ) : null}
      </div>

      <label className="mt-5 block text-sm font-medium">
        Enter Amount to Pay ($):
        <Input
          type="number"
          min="1"
          step="0.01"
          inputMode="decimal"
          placeholder="Enter Initial Amount"
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
          className="mt-2 h-11"
        />
      </label>

      <Button
        type="button"
        size="lg"
        variant="gradient"
        className="mt-5 h-12 w-full text-base font-semibold"
        disabled={loading}
        onClick={handlePay}
      >
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {!isLoggedIn ? "Sign in to Pay & Enroll" : "Pay & Enroll Now"}
      </Button>
    </div>
  );
}
