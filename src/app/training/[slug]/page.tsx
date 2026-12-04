import { notFound } from "next/navigation";
import { TrainingProgramPage } from "@/components/training/training-program-page";
import {
  getTrainingProgram,
  getTrainingProgramSlugs,
} from "@/config/training-programs";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getPublishedTrainingBySlug,
  listPublishedTrainings,
  toTrainingView,
} from "@/lib/trainings";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  try {
    const fromDb = await listPublishedTrainings();
    if (fromDb.length) {
      return fromDb.map((training) => ({ slug: training.slug }));
    }
  } catch {
    // DB may be unavailable at build time — fall back to static config.
  }
  return getTrainingProgramSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  try {
    const fromDb = await getPublishedTrainingBySlug(params.slug);
    if (fromDb) {
      return { title: fromDb.title, description: fromDb.quote };
    }
  } catch {
    // ignore and fall back
  }
  const program = getTrainingProgram(params.slug);
  return {
    title: program?.title ?? "Training",
    description: program?.quote,
  };
}

async function checkoutForTraining(trainingId: string, price: number, currency: string) {
  const session = await getAuthSession();
  const isLoggedIn = !!session?.user?.id;
  let enrolled = false;
  if (session?.user?.id) {
    const row = await prisma.trainingEnrollment.findUnique({
      where: {
        userId_trainingId: { userId: session.user.id, trainingId },
      },
      select: { id: true },
    });
    enrolled = !!row;
  }
  return {
    price: Number(price),
    currency,
    enrolled,
    isLoggedIn,
  };
}

export default async function TrainingSlugPage({
  params,
}: {
  params: { slug: string };
}) {
  try {
    const fromDb = await getPublishedTrainingBySlug(params.slug);
    if (fromDb) {
      const checkout = await checkoutForTraining(
        fromDb.id,
        Number(fromDb.price),
        fromDb.currency || "USD",
      );
      return (
        <TrainingProgramPage
          program={toTrainingView(fromDb)}
          checkout={checkout}
        />
      );
    }
  } catch {
    // fall back to static config if DB is unreachable
  }

  const program = getTrainingProgram(params.slug);
  if (!program) notFound();

  // Static fallback: still try DB price/enrollment by slug when possible.
  let checkout: Awaited<ReturnType<typeof checkoutForTraining>> | undefined;
  try {
    const fromDb = await getPublishedTrainingBySlug(params.slug);
    if (fromDb) {
      checkout = await checkoutForTraining(
        fromDb.id,
        Number(fromDb.price),
        fromDb.currency || "USD",
      );
    } else {
      const session = await getAuthSession();
      checkout = {
        price: Number(program.price) || 0,
        currency: "USD",
        isLoggedIn: !!session?.user?.id,
        enrolled: false,
      };
    }
  } catch {
    const session = await getAuthSession();
    checkout = {
      price: Number(program.price) || 0,
      currency: "USD",
      isLoggedIn: !!session?.user?.id,
      enrolled: false,
    };
  }

  return <TrainingProgramPage program={program} checkout={checkout} />;
}
