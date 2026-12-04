"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";

type TrainingEnrollCtaProps = {
  slug: string;
  ctaLabel?: string;
  price?: number;
  currency?: string;
  enrolled?: boolean;
  isLoggedIn?: boolean;
  returnPath?: string;
};

export function TrainingEnrollCta({
  slug,
  ctaLabel = "Enroll",
  price,
  currency = "USD",
  enrolled = false,
  isLoggedIn = false,
  returnPath,
}: TrainingEnrollCtaProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const callbackPath = returnPath ?? `/training/${slug}`;

  async function handleEnroll() {
    if (!isLoggedIn) {
      router.push(`/login?callbackUrl=${encodeURIComponent(callbackPath)}`);
      return;
    }
    if (!agreed || loading || enrolled) return;

    setLoading(true);
    try {
      const res = await fetch("/api/payments/create-training-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Enrollment error",
          description: json.error || "Unable to start enrollment",
          variant: "destructive",
        });
        return;
      }

      if (json.data?.unlocked) {
        toast({
          title: "Enrolled",
          description: "You are enrolled in this training program.",
        });
        router.refresh();
        return;
      }

      const checkoutUrl = json.data?.checkoutUrl;
      if (!checkoutUrl) {
        throw new Error("Stripe did not return a checkout URL.");
      }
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

  const priceLabel =
    typeof price === "number" && Number.isFinite(price)
      ? price === 0
        ? "Free"
        : formatCurrency(price, currency)
      : null;

  if (enrolled) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-3 text-center">
        <h3 className="text-2xl font-semibold">You’re enrolled</h3>
        <p className="text-sm text-muted-foreground sm:text-base">
          This live training seat is already on your account. Our team will follow up with schedule details.
          If a balance remains, use the payment link you were sent to pay the rest.
        </p>
        <Button asChild variant="outline" size="lg">
          <Link href={returnPath?.startsWith("/trainings") ? "/trainings" : "/training"}>
            Browse more trainings
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 text-center">
      <h3 className="text-2xl font-semibold">Enroll in this track</h3>
      <p className="text-sm text-muted-foreground sm:text-base">
        This is a live training seat — not a self-paced certification course.
        {priceLabel ? (
          <>
            {" "}
            Program fee: <span className="font-medium text-foreground">{priceLabel}</span>.
          </>
        ) : null}
      </p>

      <div className="flex w-full max-w-md items-start gap-3 rounded-xl border border-border bg-background/60 px-4 py-3 text-left">
        <Checkbox
          id="training-terms"
          checked={agreed}
          onCheckedChange={(value) => setAgreed(value === true)}
          className="mt-0.5"
        />
        <p className="text-sm font-normal leading-relaxed text-muted-foreground">
          <Label htmlFor="training-terms" className="cursor-pointer font-normal">
            I agree to the{" "}
          </Label>
          <Dialog>
            <DialogTrigger asChild>
              <button
                type="button"
                className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
              >
                Terms &amp; Conditions
              </button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Terms &amp; Conditions</DialogTitle>
                <DialogDescription>
                  Training enrollment cancellation, rescheduling, transfer, and refund
                  policy.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
                <section className="space-y-3">
                  <h3 className="text-base font-semibold text-foreground">
                    48-Hour Cancellation, Rescheduling &amp; Transfer Policy
                  </h3>
                  <p>
                    Candidates may cancel their enrollment, request rescheduling of
                    classes, or transfer or gift their training enrollment to another
                    individual within 48 hours of successful payment.
                  </p>
                  <p>
                    After 48 hours from the time of payment, cancellation, rescheduling,
                    and transfer requests will not be accepted. Training fees will be
                    non-refundable after this period, subject to applicable law.
                  </p>
                  <p>
                    All requests must be submitted to Amnext.tech within the specified
                    48-hour period. Rescheduling and transfers are subject to availability
                    and approval.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-base font-semibold text-foreground">
                    Cancellation and Refund Policy
                  </h3>
                  <p>
                    Candidates who request cancellation within 48 hours of successful
                    payment will be eligible for a refund of 90% of the total amount paid.
                  </p>
                  <p>
                    A 10% deduction will be applied to the total amount paid as a
                    cancellation and administrative charge.
                  </p>
                  <p>
                    Refunds will be processed through the original payment method,
                    wherever supported. The time taken for the refund to reflect in the
                    customer&apos;s account may vary depending on the bank or payment
                    provider.
                  </p>
                  <p>
                    Cancellation requests submitted after 48 hours of successful payment
                    will ordinarily not be eligible for a refund, subject to applicable
                    law.
                  </p>
                </section>
              </div>
            </DialogContent>
          </Dialog>
          .
        </p>
      </div>

      <Button
        className="min-w-[180px]"
        size="lg"
        variant="gradient"
        disabled={!agreed || loading}
        aria-disabled={!agreed || loading}
        onClick={handleEnroll}
      >
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {!isLoggedIn
          ? "Sign in to enroll"
          : price === 0
            ? "Enroll for Free"
            : priceLabel
              ? `${ctaLabel} · ${priceLabel}`
              : ctaLabel}
      </Button>

      {!agreed && (
        <p className="text-xs text-muted-foreground">
          Please agree to the Terms &amp; Conditions before enrolling.
        </p>
      )}
    </div>
  );
}
