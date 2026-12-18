import Link from "next/link";
import { LandingNav } from "@/components/landing/nav";
import { LandingFooter } from "@/components/landing/footer";

export const metadata = {
  title: "Refund Policy",
  description:
    "Refund, cancellation, and transfer policy for Amnext Academy courses and trainings.",
};

export default function RefundsPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      <main className="px-4 pb-24 pt-28 sm:px-6 lg:px-8">
        <article className="mx-auto max-w-3xl space-y-10">
          <header className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Refund Policy
            </h1>
            <p className="text-sm text-muted-foreground">
              This policy covers refunds for Amnext Academy / Amnext.tech
              purchases, including certification courses, membership plans, and
              live trainings.
            </p>
          </header>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">
              48-hour cancellation window
            </h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                You may request cancellation within 48 hours of successful
                payment. After 48 hours, fees are ordinarily non-refundable,
                subject to applicable law.
              </p>
              <p>
                Requests must be emailed to{" "}
                <a
                  href="mailto:info@amnext.tech"
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  info@amnext.tech
                </a>{" "}
                within that window and include your account email and payment
                reference.
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Eligible refund amount</h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                Approved cancellations within 48 hours are eligible for a refund
                of 90% of the amount paid. A 10% administrative charge is
                deducted from the total paid.
              </p>
              <p>
                Refunds are returned to the original payment method where
                supported. Bank or card processors may take additional time to
                post the credit.
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">
              Memberships, courses, and wallet
            </h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                Certification course and membership plan refunds follow the same
                48-hour rule unless a specific offer states otherwise at
                checkout.
              </p>
              <p>
                Wallet credits from gift cards are generally non-refundable once
                redeemed, except where required by law or if a purchase funded by
                wallet is cancelled within the eligible window (unused wallet
                portion may be restored).
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Live trainings</h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                Live training enrollments may also be rescheduled or transferred
                within 48 hours of payment, subject to availability and approval.
                See{" "}
                <Link
                  href="/terms"
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Terms &amp; Conditions
                </Link>{" "}
                for full training enrollment rules.
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
            <p>
              For refund or cancellation help, contact{" "}
              <a
                href="mailto:info@amnext.tech"
                className="font-medium text-foreground underline-offset-4 hover:underline"
              >
                info@amnext.tech
              </a>
              .
            </p>
          </section>
        </article>
      </main>
      <LandingFooter />
    </div>
  );
}
