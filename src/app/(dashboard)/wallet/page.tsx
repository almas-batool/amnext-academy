"use client";

import { useEffect, useState } from "react";
import { Loader2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WalletPageSkeleton } from "@/components/ui/page-skeletons";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";

type Tx = {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
};

export default function WalletPage() {
  const { toast } = useToast();
  const [balance, setBalance] = useState(0);
  const [available, setAvailable] = useState(0);
  const [hold, setHold] = useState(0);
  const [transactions, setTransactions] = useState<Tx[]>([]);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState(false);

  async function load() {
    const res = await fetch("/api/wallet");
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      throw new Error("Wallet API returned an invalid response. Restart the dev server and try again.");
    }
    if (!res.ok) throw new Error(json?.error || "Unable to load wallet");
    const bal = Number(json.data?.balance ?? 0);
    const held = Number(json.data?.hold ?? 0);
    const avail = Number(json.data?.available ?? Math.max(0, bal - held));
    setBalance(bal);
    setHold(held);
    setAvailable(avail);
    setTransactions(json.data?.transactions ?? []);
  }

  useEffect(() => {
    load()
      .catch((e) =>
        toast({ title: "Error", description: e.message, variant: "destructive" }),
      )
      .finally(() => setLoading(false));
  }, [toast]);

  async function redeem() {
    if (!code.trim()) return;
    setRedeeming(true);
    try {
      const res = await fetch("/api/wallet/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to redeem");
      toast({ title: "Gift card applied", description: json.message });
      setCode("");
      await load();
    } catch (error) {
      toast({
        title: "Could not redeem",
        description: error instanceof Error ? error.message : "Try again",
        variant: "destructive",
      });
    } finally {
      setRedeeming(false);
    }
  }

  if (loading) {
    return <WalletPageSkeleton />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 p-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-primary">
          <Wallet className="h-5 w-5" />
          <span className="text-sm font-medium uppercase tracking-wide">Wallet</span>
        </div>
        <h1 className="text-3xl font-bold">Your balance</h1>
        <p className="text-4xl font-semibold text-emerald-500">
          {formatCurrency(available, "USD")}
        </p>
        {hold > 0 ? (
          <p className="text-sm text-muted-foreground">
            {formatCurrency(hold, "USD")} on hold for an open checkout · total{" "}
            {formatCurrency(balance, "USD")}
          </p>
        ) : null}
        <p className="text-sm text-muted-foreground">
          Redeem a gift card to add money. Use wallet balance at checkout when buying courses
          or plans. Funds are only spent after payment succeeds.
        </p>
      </header>

      <section className="space-y-3 rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">Apply gift card</h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Enter gift card code"
            className="font-mono uppercase"
          />
          <Button onClick={redeem} disabled={redeeming || !code.trim()}>
            {redeeming ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Apply code
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Recent activity</h2>
        {transactions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No wallet activity yet.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {transactions.map((tx) => (
              <li key={tx.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium">{tx.note || tx.type}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(tx.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={
                      tx.type === "PURCHASE_DEBIT"
                        ? "font-semibold text-destructive"
                        : "font-semibold text-emerald-500"
                    }
                  >
                    {tx.type === "PURCHASE_DEBIT" ? "−" : "+"}
                    {formatCurrency(tx.amount, "USD")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Bal {formatCurrency(tx.balanceAfter, "USD")}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
