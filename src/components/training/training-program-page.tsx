import Link from "next/link";
import { CheckCircle2, ChevronLeft } from "lucide-react";
import { LandingNav } from "@/components/landing/nav";
import { LandingFooter } from "@/components/landing/footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrainingEnrollCta } from "@/components/training/training-enroll-cta";
import { TrainingSkills } from "@/components/training/training-skills";
import type { TrainingProgram } from "@/config/training-programs";
import { TRAINING_PROGRAMS } from "@/config/training-programs";

type TrainingCheckoutProps = {
  price?: number;
  currency?: string;
  enrolled?: boolean;
  isLoggedIn?: boolean;
};

export function TrainingProgramPage({
  program,
  checkout,
}: {
  program: TrainingProgram;
  checkout?: TrainingCheckoutProps;
}) {
  const related = TRAINING_PROGRAMS.filter(
    (item) => item.category === program.category && item.slug !== program.slug
  ).slice(0, 4);

  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      <main className="px-4 pb-24 pt-28 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-12">
          <Link
            href="/training"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to training
          </Link>

          <header className="space-y-4">
            <Badge variant="secondary">{program.category}</Badge>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {program.title}
            </h1>
            <h2 className="text-xl font-semibold text-foreground/90">
              {program.headline}
            </h2>
            <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
              “{program.quote}”
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {program.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {program.resourceLinks && program.resourceLinks.length > 0 ? (
              <div className="flex flex-wrap gap-3">
                {program.resourceLinks.map((resource) => (
                  <a
                    key={resource.href}
                    href={resource.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80"
                  >
                    {resource.label}
                  </a>
                ))}
              </div>
            ) : null}
          </header>

          {program.skills && program.skills.length > 0 ? (
            <TrainingSkills skills={program.skills} />
          ) : null}

          <section className="space-y-4">
            <h3 className="text-2xl font-semibold">Curriculum</h3>
            <div className="space-y-4">
              {program.modules.map((module) => (
                <Card key={module.title}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base sm:text-lg">
                      {module.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {module.items.map((item) => (
                        <li
                          key={item}
                          className="flex gap-2 text-sm text-muted-foreground"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {related.length > 0 && (
            <section className="space-y-4">
              <h3 className="text-xl font-semibold">More in {program.category}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {related.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/training/${item.slug}`}
                    className="rounded-xl border border-border bg-card p-4 text-sm transition-colors hover:border-primary/40"
                  >
                    {item.title}
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <TrainingEnrollCta
              slug={program.slug}
              ctaLabel={program.ctaLabel ?? "Enroll"}
              price={checkout?.price}
              currency={checkout?.currency}
              enrolled={checkout?.enrolled}
              isLoggedIn={checkout?.isLoggedIn}
            />
          </section>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
