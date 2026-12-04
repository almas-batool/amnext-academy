"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PaymentLinkCopy } from "@/components/training/payment-link-copy";

type TrainingRow = {
  id: string;
  slug: string;
  title: string;
  category: string;
  headline: string;
  quote: string;
  format: "ONE_TO_ONE" | "BATCH" | "OTHER";
  price: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  durationMonths: number | null;
  highlights: string[];
  ctaLabel: string;
  enrollmentCount: number;
};

export function TrainingAdmin() {
  const [rows, setRows] = useState<TrainingRow[]>([]);
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/trainings", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Unable to load trainings");
    setRows(json.data);
  }

  useEffect(() => {
    load().catch((error) => setMessage(error.message));
  }, []);

  async function createTraining(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const form = event.currentTarget;
    const values = new FormData(form);
    const res = await fetch("/api/admin/trainings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: values.get("title"),
        slug: values.get("slug"),
        category: values.get("category"),
        headline: values.get("headline"),
        quote: values.get("quote"),
        price: values.get("price"),
        format: values.get("format"),
        status: values.get("status"),
        durationMonths: values.get("durationMonths"),
        highlightsText: values.get("highlightsText"),
        ctaLabel: values.get("ctaLabel"),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Unable to create training");
      return;
    }
    form.reset();
    setMessage("Training created.");
    await load();
  }

  async function saveTraining(row: TrainingRow, patch: Record<string, unknown>) {
    setBusyId(row.id);
    setMessage("");
    try {
      const res = await fetch("/api/admin/trainings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, ...patch }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to save");
      setMessage(`${row.title} saved.`);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="max-w-6xl space-y-8">
      <header>
        <h1 className="text-3xl font-bold">Trainings</h1>
        <p className="mt-1 text-muted-foreground">
          Manage live training programs (one-to-one / batch), prices, and publish status.
        </p>
      </header>

      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}

      <form onSubmit={createTraining} className="space-y-4 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-semibold">Create training</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Title
            <input name="title" required className="mt-1 w-full rounded border bg-background p-2" />
          </label>
          <label className="block text-sm">
            Slug
            <input name="slug" placeholder="auto-from-title" className="mt-1 w-full rounded border bg-background p-2" />
          </label>
          <label className="block text-sm">
            Category
            <input name="category" defaultValue="Forward Deployed Engineer" className="mt-1 w-full rounded border bg-background p-2" />
          </label>
          <label className="block text-sm">
            Price (USD)
            <input name="price" type="number" min="0" step="0.01" required defaultValue="0" className="mt-1 w-full rounded border bg-background p-2" />
          </label>
          <label className="block text-sm">
            Format
            <select name="format" defaultValue="OTHER" className="mt-1 w-full rounded border bg-background p-2">
              <option value="ONE_TO_ONE">One-to-One</option>
              <option value="BATCH">Batch</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label className="block text-sm">
            Status
            <select name="status" defaultValue="DRAFT" className="mt-1 w-full rounded border bg-background p-2">
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
          <label className="block text-sm">
            Duration (months)
            <input name="durationMonths" type="number" min="1" className="mt-1 w-full rounded border bg-background p-2" />
          </label>
          <label className="block text-sm">
            CTA label
            <input name="ctaLabel" defaultValue="Enroll" className="mt-1 w-full rounded border bg-background p-2" />
          </label>
        </div>
        <label className="block text-sm">
          Headline
          <input name="headline" required className="mt-1 w-full rounded border bg-background p-2" />
        </label>
        <label className="block text-sm">
          Quote / overview
          <textarea name="quote" required rows={3} className="mt-1 w-full rounded border bg-background p-2" />
        </label>
        <label className="block text-sm">
          Highlights (one per line)
          <textarea name="highlightsText" rows={4} className="mt-1 w-full rounded border bg-background p-2" />
        </label>
        <Button type="submit">Create training</Button>
      </form>

      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Existing trainings ({rows.length})</h2>
        {rows.map((row) => (
          <details key={row.id} className="rounded-lg border border-border bg-card p-4">
            <summary className="cursor-pointer">
              <span className="font-medium">{row.title}</span>
              <span className="ml-2 text-xs text-muted-foreground">
                {row.status} · ${row.price} · {row.enrollmentCount} enrollments
              </span>
            </summary>
            <form
              className="mt-4 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                saveTraining(row, {
                  title: form.get("title"),
                  headline: form.get("headline"),
                  quote: form.get("quote"),
                  category: form.get("category"),
                  price: form.get("price"),
                  format: form.get("format"),
                  status: form.get("status"),
                  durationMonths: form.get("durationMonths"),
                  ctaLabel: form.get("ctaLabel"),
                  highlightsText: form.get("highlightsText"),
                });
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm">
                  Title
                  <input name="title" defaultValue={row.title} className="mt-1 w-full rounded border bg-background p-2" />
                </label>
                <label className="block text-sm">
                  Category
                  <input name="category" defaultValue={row.category} className="mt-1 w-full rounded border bg-background p-2" />
                </label>
                <label className="block text-sm">
                  Price
                  <input name="price" type="number" min="0" step="0.01" defaultValue={row.price} className="mt-1 w-full rounded border bg-background p-2" />
                </label>
                <label className="block text-sm">
                  Format
                  <select name="format" defaultValue={row.format} className="mt-1 w-full rounded border bg-background p-2">
                    <option value="ONE_TO_ONE">One-to-One</option>
                    <option value="BATCH">Batch</option>
                    <option value="OTHER">Other</option>
                  </select>
                </label>
                <label className="block text-sm">
                  Status
                  <select name="status" defaultValue={row.status} className="mt-1 w-full rounded border bg-background p-2">
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </label>
                <label className="block text-sm">
                  Duration months
                  <input
                    name="durationMonths"
                    type="number"
                    min="1"
                    defaultValue={row.durationMonths ?? ""}
                    className="mt-1 w-full rounded border bg-background p-2"
                  />
                </label>
              </div>
              <label className="block text-sm">
                Headline
                <input name="headline" defaultValue={row.headline} className="mt-1 w-full rounded border bg-background p-2" />
              </label>
              <label className="block text-sm">
                Quote
                <textarea name="quote" rows={3} defaultValue={row.quote} className="mt-1 w-full rounded border bg-background p-2" />
              </label>
              <label className="block text-sm">
                CTA label
                <input name="ctaLabel" defaultValue={row.ctaLabel} className="mt-1 w-full rounded border bg-background p-2" />
              </label>
              <label className="block text-sm">
                Highlights (one per line)
                <textarea
                  name="highlightsText"
                  rows={4}
                  defaultValue={(row.highlights ?? []).join("\n")}
                  className="mt-1 w-full rounded border bg-background p-2"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busyId === row.id}>
                  {busyId === row.id ? "Saving…" : "Save edits"}
                </Button>
                <Button asChild type="button" variant="outline">
                  <Link href={`/training/${row.slug}`} target="_blank">
                    Open page
                  </Link>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Slug: {row.slug}</p>
              {row.price > 0 ? (
                <PaymentLinkCopy slug={row.slug} defaultAmount={row.price} />
              ) : null}
            </form>
          </details>
        ))}
        {!rows.length && <p className="text-sm text-muted-foreground">No trainings yet. Run seed or create one above.</p>}
      </div>
    </div>
  );
}
