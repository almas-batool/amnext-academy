import type { ReactNode } from "react";
import Link from "next/link";
import { CoursePaymentCheckout } from "@/components/training/course-payment-checkout";
import {
  getTrainingProgram,
  getTrainingProgramSlugs,
  resolveTrainingSlug,
} from "@/config/training-programs";
import { getAuthSession } from "@/lib/auth";
import {
  parseTrainingChargeAmount,
  trainingBalance,
} from "@/lib/payments/training-amount";
import { prisma } from "@/lib/prisma";
import { getPublishedTrainingBySlug } from "@/lib/trainings";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Course Payment",
  description: "Pay an initial or remaining amount for an AMNEXT training seat.",
};

type PageProps = {
  searchParams: { course?: string; actual?: string };
};

function ErrorCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-xl shadow-violet-950/10">
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        <div className="mt-2 text-sm text-muted-foreground">{children}</div>
        <Link
          href="/training"
          className="mt-5 inline-block text-sm font-medium text-primary underline underline-offset-4"
        >
          Browse trainings
        </Link>
      </div>
    </main>
  );
}

export default async function CoursePaymentPage({ searchParams }: PageProps) {
  const rawCourse = (searchParams.course ?? "").trim();
  const slug = resolveTrainingSlug(rawCourse);
  const actualFromLink = parseTrainingChargeAmount(searchParams.actual);

  if (!slug) {
    return (
      <ErrorCard title="Invalid payment link">
        <p>
          Use{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
            /course-payment/?course=slug&amp;actual=8999
          </code>
        </p>
      </ErrorCard>
    );
  }

  let training: {
    id?: string;
    slug: string;
    title: string;
    price: number;
    currency: string;
  } | null = null;

  try {
    const fromDb = await getPublishedTrainingBySlug(slug);
    if (fromDb) {
      training = {
        id: fromDb.id,
        slug: fromDb.slug,
        title: fromDb.title,
        price: Number(fromDb.price),
        currency: fromDb.currency || "USD",
      };
    }
  } catch {
    // fall through
  }

  if (!training) {
    const program = getTrainingProgram(slug);
    if (!program) {
      const examples = getTrainingProgramSlugs().slice(0, 2);
      return (
        <ErrorCard title="Training not found">
          <p>
            No match for{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
              {slug}
            </code>
          </p>
          {examples[0] ? (
            <p className="mt-2 text-xs">Example slug: {examples[0]}</p>
          ) : null}
        </ErrorCard>
      );
    }
    training = {
      slug: program.slug,
      title: program.title,
      price: program.price ?? 0,
      currency: "USD",
    };
  }

  const listPrice = actualFromLink ?? training.price;
  const session = await getAuthSession();
  let paidSoFar = 0;
  if (session?.user?.id && training.id) {
    const enrollment = await prisma.trainingEnrollment.findUnique({
      where: {
        userId_trainingId: {
          userId: session.user.id,
          trainingId: training.id,
        },
      },
      select: { paidAmount: true },
    });
    paidSoFar = enrollment ? Number(enrollment.paidAmount) : 0;
  }

  const balance = trainingBalance(listPrice, paidSoFar);
  const displayName = rawCourse || training.slug;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <CoursePaymentCheckout
        slug={training.slug}
        displayName={displayName}
        listPrice={listPrice}
        paidSoFar={paidSoFar}
        currency={training.currency}
        isLoggedIn={!!session?.user?.id}
        fullyPaid={balance.status === "PAID" || balance.status === "FREE"}
      />
    </main>
  );
}
