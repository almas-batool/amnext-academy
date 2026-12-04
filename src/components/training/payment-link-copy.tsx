"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildCoursePaymentPath } from "@/lib/payments/training-amount";

type PaymentLinkCopyProps = {
  slug: string;
  defaultAmount: number;
  compact?: boolean;
};

export function PaymentLinkCopy({
  slug,
  defaultAmount,
  compact = false,
}: PaymentLinkCopyProps) {
  // `actual` = full tuition on the link; student enters how much to pay now on the page.
  const [amount, setAmount] = useState(
    String(defaultAmount > 0 ? defaultAmount : 8999),
  );
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const path = useMemo(() => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) return "";
    return buildCoursePaymentPath(slug, value);
  }, [amount, slug]);

  const displayUrl = path ? `${origin}${path}` : "";

  async function copyLink() {
    if (!path) return;
    const url = `${window.location.origin}${path}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div
      className={
        compact
          ? "space-y-2"
          : "space-y-3 rounded-xl border border-border bg-muted/20 p-4"
      }
    >
      {!compact ? (
        <div>
          <p className="text-sm font-medium">Installment payment link</p>
          <p className="text-xs text-muted-foreground">
            Email this link. <code className="rounded bg-muted px-1 py-0.5 text-[10px]">actual</code>{" "}
            is the full tuition — the student enters how much to pay now on the page.
          </p>
        </div>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="block flex-1 text-sm">
          Original tuition in link (USD)
          <Input
            type="number"
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1"
          />
        </label>
        <Button type="button" variant="outline" onClick={copyLink} disabled={!path}>
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
      {path ? (
        <p className="break-all font-mono text-[11px] text-muted-foreground">
          {displayUrl || path}
        </p>
      ) : (
        <p className="text-xs text-destructive">Enter a valid amount greater than 0.</p>
      )}
    </div>
  );
}
