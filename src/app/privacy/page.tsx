import { LandingNav } from "@/components/landing/nav";
import { LandingFooter } from "@/components/landing/footer";

export const metadata = {
  title: "Privacy Policy",
  description:
    "How Amnext Academy collects, uses, and protects personal information.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      <main className="px-4 pb-24 pt-28 sm:px-6 lg:px-8">
        <article className="mx-auto max-w-3xl space-y-10">
          <header className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="text-sm text-muted-foreground">
              Last updated: {new Date().toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
              . This policy explains how Amnext Academy / Amnext.tech handles your
              information.
            </p>
          </header>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Information we collect</h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                We collect account details you provide (such as name, email, and
                profile photo), payment-related records needed to fulfill
                purchases, and learning activity (enrollments, progress, exam
                attempts, certificates).
              </p>
              <p>
                Technical data such as device/browser type, IP address, and
                approximate location may be collected automatically to keep the
                platform secure and reliable.
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">How we use information</h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                We use your information to create and manage your account, process
                payments, deliver courses and certifications, provide support,
                improve product quality, and send important service messages
                (receipts, enrollment confirmations, security notices).
              </p>
              <p>
                Marketing emails are sent only where allowed and can be opted out
                of where applicable.
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Payments and processors</h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                Card payments are processed by Stripe. We do not store full card
                numbers on our servers. Wallet and gift-card balances are stored
                securely to complete enrollments you authorize.
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Sharing</h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                We share data with service providers that help us operate the
                platform (for example hosting, email delivery, and payment
                processing), only as needed to provide the service. We do not sell
                personal information.
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Data retention and security</h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                We retain account and learning records for as long as needed to
                provide the service and meet legal or accounting requirements.
                Reasonable technical and organizational measures are used to
                protect your data.
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Your choices</h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                You may update profile information from your account settings.
                For access, correction, or deletion requests, contact us at the
                email below. Some records may be retained where required by law
                or for legitimate business needs (for example completed payment
                history).
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
            <p>
              Questions about privacy:{" "}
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
