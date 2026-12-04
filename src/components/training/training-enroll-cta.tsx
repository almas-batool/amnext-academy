"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";

type TrainingEnrollCtaProps = {
  slug: string;
  ctaLabel?: string;
  price?: number;
  currency?: string;
  enrolled?: boolean;
  isLoggedIn?: boolean;
};

export function TrainingEnrollCta({
  slug,
  ctaLabel = "Enroll",
  price,
  currency = "USD",
  enrolled = false,
  isLoggedIn = false,
}: TrainingEnrollCtaProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleEnroll() {
    if (!isLoggedIn) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/training/${slug}`)}`);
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
        </p>
        <Button asChild variant="outline" size="lg">
          <Link href="/training">Browse more trainings</Link>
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
        <Label
          htmlFor="training-terms"
          className="cursor-pointer text-sm font-normal leading-relaxed text-muted-foreground"
        >
          I agree to the{" "}
          <Link
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
            onClick={(event) => event.stopPropagation()}
          >
            Terms &amp; Conditions
          </Link>
          .
        </Label>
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
