"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

type TrainingEnrollCtaProps = {
  ctaLabel?: string;
};

export function TrainingEnrollCta({ ctaLabel = "Enroll" }: TrainingEnrollCtaProps) {
  const [agreed, setAgreed] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 text-center">
      <h3 className="text-2xl font-semibold">Enroll in this track</h3>
      <p className="text-sm text-muted-foreground sm:text-base">
        Get expert-led training with practical projects and certification guidance.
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
        disabled={!agreed}
        aria-disabled={!agreed}
      >
        {ctaLabel}
      </Button>

      {!agreed && (
        <p className="text-xs text-muted-foreground">
          Please agree to the Terms &amp; Conditions before enrolling.
        </p>
      )}
    </div>
  );
}
