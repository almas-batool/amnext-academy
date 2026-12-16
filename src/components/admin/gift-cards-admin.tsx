"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";

type GiftCard = {
  id: string;
  code: string;
  amount: number;
  maxRedemptions: number;
  redemptionCount: number;
  active: boolean;
  expiresAt: string | null;
  note: string | null;
  createdAt: string;
};

function formatExpiryDate(value: string | null) {
  if (!value) return "No expiry";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function todayInputValue() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function GiftCardsAdmin() {
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/gift-cards", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Unable to load gift cards");
    setCards(
      (json.data ?? []).map((c: GiftCard) => ({
        ...c,
        active: Boolean(c.active),
        amount: Number(c.amount),
      })),
    );
  }

  useEffect(() => {
    load().catch((e) => setMessage(e.message));
  }, []);

  async function createCard(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const res = await fetch("/api/admin/gift-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: values.get("code") || undefined,
          amount: values.get("amount"),
          maxRedemptions: values.get("maxRedemptions"),
          expiresAt: values.get("expiresAt") || null,
          note: values.get("note") || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to create gift card");
      form.reset();
      setMessage(json.message || "Gift card created.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive(card: GiftCard) {
    if (togglingId) return;
    setMessage("");
    setTogglingId(card.id);
    const nextActive = !card.active;

    // Optimistic UI so Disable/Enable feels instant
    setCards((prev) =>
      prev.map((c) => (c.id === card.id ? { ...c, active: nextActive } : c)),
    );

    try {
      const res = await fetch("/api/admin/gift-cards", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ id: card.id, active: nextActive }),
      });
      const json = await res.json();
      if (!res.ok) {
        // Revert
        setCards((prev) =>
          prev.map((c) => (c.id === card.id ? { ...c, active: card.active } : c)),
        );
        setMessage(json.error || "Unable to update gift card");
        return;
      }

      const updated = json.data as GiftCard | undefined;
      if (updated?.id) {
        setCards((prev) =>
          prev.map((c) =>
            c.id === updated.id
              ? {
                  ...c,
                  ...updated,
                  active: Boolean(updated.active),
                  amount: Number(updated.amount),
                }
              : c,
          ),
        );
      }
      setMessage(
        nextActive
          ? `${card.code} is enabled again.`
          : `${card.code} is disabled. Users can no longer redeem it.`,
      );
    } catch (error) {
      setCards((prev) =>
        prev.map((c) => (c.id === card.id ? { ...c, active: card.active } : c)),
      );
      setMessage(error instanceof Error ? error.message : "Unable to update");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <h1 className="text-3xl font-bold">Gift cards</h1>
        <p className="mt-1 text-muted-foreground">
          Create codes that add money to a user&apos;s wallet when redeemed. Every wallet starts at $0.
          Disable a code to block new redemptions.
        </p>
      </header>

      {message ? (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      ) : null}

      <form
        onSubmit={createCard}
        className="space-y-4 rounded-xl border border-border bg-card p-5"
      >
        <h2 className="text-xl font-semibold">Create gift card</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            Code (optional — auto-generated if empty)
            <Input
              name="code"
              placeholder="AMNEXT1000"
              className="mt-1 uppercase"
            />
          </label>
          <label className="block text-sm">
            Amount (USD)
            <Input
              name="amount"
              type="number"
              min="1"
              step="0.01"
              required
              defaultValue={1000}
              className="mt-1"
            />
          </label>
          <label className="block text-sm">
            Max redemptions
            <Input
              name="maxRedemptions"
              type="number"
              min="1"
              step="1"
              defaultValue={1}
              className="mt-1"
            />
          </label>
          <label className="block text-sm">
            Expiry date (optional)
            <Input
              name="expiresAt"
              type="date"
              min={todayInputValue()}
              className="mt-1 text-foreground"
            />
            <span className="mt-1 block text-xs text-muted-foreground">
              Pick a calendar date (shown as day/month/year). Valid until end of that day.
            </span>
          </label>
        </div>
        <label className="block text-sm">
          Note (optional)
          <Input name="note" className="mt-1" />
        </label>
        <Button type="submit" disabled={loading}>
          {loading ? "Creating…" : "Create gift card"}
        </Button>
      </form>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Existing cards</h2>
        {cards.length === 0 ? (
          <p className="text-sm text-muted-foreground">No gift cards yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/40 text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Redemptions</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Expires</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {cards.map((card) => (
                  <tr key={card.id} className="border-t border-border">
                    <td className="px-4 py-3 font-mono font-semibold">{card.code}</td>
                    <td className="px-4 py-3">{formatCurrency(card.amount, "USD")}</td>
                    <td className="px-4 py-3">
                      {card.redemptionCount}/{card.maxRedemptions}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          card.active
                            ? "font-medium text-emerald-500"
                            : "font-medium text-muted-foreground"
                        }
                      >
                        {card.active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatExpiryDate(card.expiresAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant={card.active ? "destructive" : "outline"}
                        disabled={togglingId === card.id}
                        onClick={() => toggleActive(card)}
                      >
                        {togglingId === card.id
                          ? "Saving…"
                          : card.active
                            ? "Disable"
                            : "Enable"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
