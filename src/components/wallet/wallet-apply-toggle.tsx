"use client";

import { useEffect, useState } from "react";
import { formatCurrency } from "@/lib/utils";

type WalletApplyToggleProps = {
  enabled: boolean;
  onEnabledChange: (next: boolean) => void;
  chargeAmount?: number;
  /** Reports how much wallet can apply to this charge (0 when hidden/unavailable). */
  onApplicableChange?: (applicable: number) => void;
};

export function WalletApplyToggle({
  enabled,
  onEnabledChange,
  chargeAmount,
  onApplicableChange,
}: WalletApplyToggleProps) {
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/wallet")
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled) {
          const available = Number(json.data?.available ?? json.data?.balance ?? 0);
          setBalance(Number.isFinite(available) ? available : 0);
        }
      })
      .catch(() => {
        if (!cancelled) setBalance(0);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const applicable =
    balance != null && balance > 0
      ? typeof chargeAmount === "number" && chargeAmount > 0
        ? Math.min(balance, chargeAmount)
        : balance
      : 0;

  useEffect(() => {
    onApplicableChange?.(applicable);
  }, [applicable, onApplicableChange]);

  if (balance == null || balance <= 0) return null;

  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-muted/30 p-3 text-sm">
      <input
        type="checkbox"
        className="mt-1"
        checked={enabled}
        onChange={(e) => onEnabledChange(e.target.checked)}
      />
      <span>
        <span className="font-medium text-foreground">Use wallet balance</span>
        <span className="mt-0.5 block text-muted-foreground">
          Available {formatCurrency(balance, "USD")}
          {applicable > 0
            ? ` · up to ${formatCurrency(applicable, "USD")} on this payment`
            : ""}
        </span>
      </span>
    </label>
  );
}
