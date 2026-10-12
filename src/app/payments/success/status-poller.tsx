"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function PaymentStatusPoller({ sessionId }: { sessionId: string }) {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;

    const check = async () => {
      attempts += 1;
      try {
        const response = await fetch(`/api/payments/status?session_id=${encodeURIComponent(sessionId)}`, {
          cache: "no-store",
        });
        const result = await response.json();
        if (active && result.status === "paid") {
          router.refresh();
          return;
        }
      } catch {
        // Keep the processing state; the user can leave and revisit later.
      }
      if (active && attempts < 15) timer = setTimeout(check, 2000);
    };

    timer = setTimeout(check, 1500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [router, sessionId]);

  return null;
}
