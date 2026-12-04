import Link from "next/link";
import { LandingNav } from "@/components/landing/nav";
import { LandingFooter } from "@/components/landing/footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TRAINING_PROGRAMS } from "@/config/training-programs";
import { listPublishedTrainings, toTrainingView } from "@/lib/trainings";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Training Programs",
  description: "Live one-to-one and batch training programs from AMNEXT Academy.",
};

export default async function TrainingIndexPage() {
  let trainings = await listPublishedTrainings();
  // Build/preview without DATABASE_URL: fall back to static program config.
  const cards = trainings.length
    ? trainings.map((training) => ({
        key: training.id,
        slug: training.slug,
        title: training.title,
        category: training.category,
        quote: toTrainingView(training).quote,
        price: Number(training.price),
        currency: training.currency || "USD",
      }))
    : TRAINING_PROGRAMS.map((program) => ({
        key: program.slug,
        slug: program.slug,
        title: program.title,
        category: program.category,
        quote: program.quote,
        price: program.price,
        currency: "USD",
      }));

  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      <main className="px-4 pb-24 pt-28 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-8">
          <header className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Training Programs</h1>
            <p className="max-w-3xl text-muted-foreground">
              Live mentorship and cohort trainings. Browse published programs and enroll when ready.
            </p>
          </header>

          {!cards.length ? (
            <p className="text-sm text-muted-foreground">
              No published trainings yet. Seed the database or publish from Admin → Trainings.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {cards.map((training) => (
                <Card key={training.key}>
                  <CardHeader className="space-y-2">
                    <Badge variant="secondary" className="w-fit">
                      {training.category}
                    </Badge>
                    <CardTitle className="text-lg leading-snug">{training.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="line-clamp-3 text-sm text-muted-foreground">{training.quote}</p>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-lg font-semibold">
                        {formatCurrency(training.price, training.currency)}
                      </p>
                      <Link
                        href={`/training/${training.slug}`}
                        className="text-sm font-medium text-primary underline underline-offset-4"
                      >
                        View details
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
