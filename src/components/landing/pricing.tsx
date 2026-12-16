"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WalletApplyToggle } from "@/components/wallet/wallet-apply-toggle";

type Plan = {
  slug: string; name: string; price: number; currency: string;
  courseDifficulties: string[]; monthlyCodingSessions: number; mentorshipSessions: number;
};

function planFeatures(plan: Plan) {
  const levels = plan.courseDifficulties.map((level) => ({ BEGINNER: "Basic", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" }[level] ?? level));
  const courses = plan.slug === "unlimited" ? "All courses" : `All ${levels.join(" + ")} courses`;
  const coding = plan.slug === "basic" ? "Basic learning access" : plan.slug === "intermediate" ? "Limited coding practice" : plan.monthlyCodingSessions < 0 ? "Unlimited, highest coding practice" : "More coding practice";
  return [courses, coding, ...(plan.mentorshipSessions ? [`${plan.mentorshipSessions} mentorship sessions after course completion`] : [])];
}

export function PricingSection() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [useWallet, setUseWallet] = useState(false);
  const { data: session } = useSession();
  const router = useRouter();

  useEffect(() => {
    fetch("/api/pricing/plans", { cache: "no-store" })
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || "Unable to load plans");
        setPlans(json.data.plans);
        setCurrentPlan(json.data.activePlan);
      })
      .catch((reason) => setError(reason.message));
  }, []);

  async function choosePlan(slug: string) {
    if (!session) { router.push(`/login?callbackUrl=${encodeURIComponent("/pricing")}`); return; }
    setLoadingPlan(slug); setError("");
    try {
      const response = await fetch("/api/payments/create-plan-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, useWallet }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Unable to start checkout");
      if (json.data?.unlocked) {
        router.refresh();
        setCurrentPlan(slug);
        setLoadingPlan(null);
        return;
      }
      if (json.data.checkoutUrl) window.location.assign(json.data.checkoutUrl);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to start checkout");
      setLoadingPlan(null);
    }
  }

  return (
    <section id="pricing" className="py-24 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">Choose your learning plan</h2>
          <p className="text-muted-foreground">
            Early plans (yearly) — choose a learning level that fits you. All prices are in USD.
          </p>
        </div>
        {error && <p role="alert" className="mb-5 text-center text-sm text-red-400">{error}</p>}
        {session ? (
          <div className="mx-auto mb-8 max-w-md">
            <WalletApplyToggle enabled={useWallet} onEnabledChange={setUseWallet} />
          </div>
        ) : null}
        {!plans.length && !error ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-4 rounded-2xl border border-border bg-card p-6">
                <Skeleton className="h-6 w-28" />
                <Skeleton className="h-10 w-24" />
                <div className="space-y-3 py-4">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {plans.map((plan, index) => {
              const active = plan.slug === currentPlan;
              return <motion.div key={plan.slug} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.08 }}
                className={`relative rounded-2xl border p-6 flex flex-col ${plan.slug === "advanced" ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                {plan.slug === "advanced" && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">Popular</span>}
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <p className="mt-3 text-4xl font-bold">
                  ${plan.price.toFixed(0)}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">USD / year</span>
                </p>
                <ul className="my-7 flex-1 space-y-3">
                  {planFeatures(plan).map((feature) => <li key={feature} className="flex gap-2 text-sm"><Check className="h-4 w-4 shrink-0 text-emerald-400" />{feature}</li>)}
                </ul>
                <Button onClick={() => choosePlan(plan.slug)} disabled={active || loadingPlan !== null} variant={plan.slug === "advanced" ? "gradient" : "outline"}>
                  {loadingPlan === plan.slug && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {active ? "Current plan" : loadingPlan === plan.slug ? "Connecting to Stripe…" : `Choose ${plan.name}`}
                </Button>
              </motion.div>;
            })}
          </div>
        )}
      </div>
    </section>
  );
}
