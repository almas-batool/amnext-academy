import { LandingNav } from "@/components/landing/nav";
import { LandingFooter } from "@/components/landing/footer";

export const metadata = {
  title: "Terms & Conditions",
  description:
    "Terms & Conditions for Amnext Academy training enrollments, cancellation, rescheduling, transfer, and refunds.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      <main className="px-4 pb-24 pt-28 sm:px-6 lg:px-8">
        <article className="mx-auto max-w-3xl space-y-10">
          <header className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Terms & Conditions
            </h1>
            <p className="text-sm text-muted-foreground">
              These Terms & Conditions apply to training enrollments with Amnext Academy /
              Amnext.tech.
            </p>
          </header>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">
              48-Hour Cancellation, Rescheduling & Transfer Policy
            </h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                Candidates may cancel their enrollment, request rescheduling of classes, or
                transfer or gift their training enrollment to another individual within 48
                hours of successful payment.
              </p>
              <p>
                After 48 hours from the time of payment, cancellation, rescheduling, and
                transfer requests will not be accepted. Training fees will be non-refundable
                after this period, subject to applicable law.
              </p>
              <p>
                All requests must be submitted to Amnext.tech within the specified 48-hour
                period. Rescheduling and transfers are subject to availability and approval.
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Cancellation and Refund Policy</h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                Candidates who request cancellation within 48 hours of successful payment
                will be eligible for a refund of 90% of the total amount paid.
              </p>
              <p>
                A 10% deduction will be applied to the total amount paid as a cancellation
                and administrative charge.
              </p>
              <p>
                Refunds will be processed through the original payment method, wherever
                supported. The time taken for the refund to reflect in the customer’s
                account may vary depending on the bank or payment provider.
              </p>
              <p>
                Cancellation requests submitted after 48 hours of successful payment will
                ordinarily not be eligible for a refund, subject to applicable law.
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
            <p>
              For cancellation, rescheduling, or transfer requests, contact{" "}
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
