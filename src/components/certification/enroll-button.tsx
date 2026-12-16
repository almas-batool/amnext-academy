// ─────────────────────────────────────────────────────────────
// src/components/certification/enroll-button.tsx
// Handles free enrollment and Stripe checkout.
// ─────────────────────────────────────────────────────────────
"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { WalletApplyToggle } from "@/components/wallet/wallet-apply-toggle";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";

interface EnrollButtonProps {
  certId: string;
  price: number;
  currency: string;
  certTitle: string;
  isLoggedIn: boolean;
  /** Show the large due-today price above the wallet toggle (default true). */
  showPrice?: boolean;
  listPrice?: number;
}

function roundMoney(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function EnrollButton({
  certId,
  price,
  currency,
  certTitle: _certTitle,
  isLoggedIn,
  showPrice = true,
  listPrice,
}: EnrollButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [useWallet, setUseWallet] = useState(false);
  const [walletApplicable, setWalletApplicable] = useState(0);

  const onApplicableChange = useCallback((amount: number) => {
    setWalletApplicable(Number.isFinite(amount) ? roundMoney(amount) : 0);
  }, []);

  const walletCredit = useWallet ? Math.min(walletApplicable, price) : 0;
  const dueToday = roundMoney(Math.max(0, price - walletCredit));
  const currencyCode = currency || "USD";
  const catalogList = listPrice != null ? listPrice : price;

  async function handleEnroll() {
    if (!isLoggedIn) {
      router.push(`/login?callbackUrl=/certifications/${certId}`);
      return;
    }

    setLoading(true);

    try {
      const enrollRes = await fetch(`/api/certifications/${certId}/enroll`, {
        method: "POST",
      });

      const enrollJson = await enrollRes.json();

      if (!enrollRes.ok) {
        toast({
          title: "Error",
          description: enrollJson.error,
          variant: "destructive",
        });
        return;
      }

      if (!enrollJson.requiresPayment) {
        toast({
          title: "Enrolled Successfully",
          description: "You can now start learning.",
        });

        router.push(`/certifications/${certId}/learn`);
        router.refresh();
        return;
      }

      const paymentRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          certId,
          gateway: "STRIPE",
          useWallet,
        }),
      });

      const paymentJson = await paymentRes.json();

      if (!paymentRes.ok) {
        toast({
          title: "Payment Error",
          description: paymentJson.error,
          variant: "destructive",
        });
        return;
      }

      const checkoutUrl = paymentJson.data?.checkoutUrl;
      if (paymentJson.data?.unlocked) {
        toast({
          title: "Enrolled",
          description:
            paymentJson.data.walletApplied > 0
              ? `Paid with wallet (${formatCurrency(paymentJson.data.walletApplied, "USD")}).`
              : "You can now start learning.",
        });
        router.push(`/certifications/${certId}/learn`);
        router.refresh();
        return;
      }
      if (!checkoutUrl) {
        throw new Error("Stripe did not return a checkout URL.");
      }
      window.location.href = checkoutUrl;
    } catch (err) {
      console.error(err);

      toast({
        title: "Something went wrong",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  const buyLabel =
    price === 0
      ? "Enroll for Free"
      : dueToday <= 0
        ? "Pay with wallet"
        : `Buy for ${formatCurrency(dueToday, currencyCode)}`;

  return (
    <div className="w-full space-y-3">
      {showPrice && price > 0 ? (
        <div className="text-center">
          <div className="text-4xl font-bold">
            {formatCurrency(dueToday, currencyCode)}
          </div>
          {walletCredit > 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">
              <span className="line-through">{formatCurrency(price, currencyCode)}</span>
              {" · "}
              wallet −{formatCurrency(walletCredit, currencyCode)}
            </p>
          ) : catalogList > price ? (
            <p className="text-sm text-muted-foreground line-through">
              {formatCurrency(catalogList, currencyCode)}
            </p>
          ) : null}
        </div>
      ) : null}

      {isLoggedIn && price > 0 ? (
        <WalletApplyToggle
          enabled={useWallet}
          onEnabledChange={setUseWallet}
          chargeAmount={price}
          onApplicableChange={onApplicableChange}
        />
      ) : null}
      <Button
        onClick={handleEnroll}
        disabled={loading}
        className="w-full"
        variant="gradient"
        size="lg"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        ) : (
          <ShoppingCart className="w-4 h-4 mr-2" />
        )}

        {buyLabel}
      </Button>
    </div>
  );
}
