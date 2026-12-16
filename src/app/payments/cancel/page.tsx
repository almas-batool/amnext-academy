"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PaymentStatusSkeleton, PageHeaderSkeleton } from "@/components/ui/page-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

function CancelContent() {
  const params = useSearchParams();
  const sessionId = params.get("session_id") ?? "";
  const [message, setMessage] = useState("Canceling checkout…");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!sessionId) {
        setMessage("Checkout was canceled.");
        setDone(true);
        return;
      }
      try {
        const res = await fetch("/api/payments/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId }),
        });
        const json = await res.json().catch(() => ({}));
        if (!cancelled) {
          setMessage(json.message || "Checkout was canceled. Wallet funds were released if any were held.");
          setDone(true);
        }
      } catch {
        if (!cancelled) {
          setMessage("Checkout was canceled.");
          setDone(true);
        }
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  if (!done) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 p-6 text-center">
        <Skeleton className="h-12 w-12 rounded-full" />
        <PageHeaderSkeleton className="flex flex-col items-center" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">Payment canceled</h1>
      <p className="text-sm text-muted-foreground">{message}</p>
      <div className="flex gap-3">
        <Button asChild variant="outline">
          <Link href="/wallet">Open wallet</Link>
        </Button>
        <Button asChild>
          <Link href="/dashboard">Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense fallback={<PaymentStatusSkeleton />}>
      <CancelContent />
    </Suspense>
  );
}
