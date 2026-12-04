import { notFound, redirect } from "next/navigation";
import { TrainingProgramPage } from "@/components/training/training-program-page";
import { getTrainingProgram } from "@/config/training-programs";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getPublishedTrainingBySlug,
  toTrainingView,
} from "@/lib/trainings";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}) {
  try {
    const fromDb = await getPublishedTrainingBySlug(params.slug);
    if (fromDb) {
      return { title: fromDb.title, description: fromDb.quote };
    }
  } catch {
    // ignore
  }
  const program = getTrainingProgram(params.slug);
  return {
    title: program?.title ?? "Training",
    description: program?.quote,
  };
}

async function checkoutForTraining(
  trainingId: string,
  price: number,
  currency: string,
  userId: string,
) {
  const row = await prisma.trainingEnrollment.findUnique({
    where: {
      userId_trainingId: { userId, trainingId },
    },
    select: { id: true },
  });
  return {
    price: Number(price),
    currency,
    enrolled: !!row,
    isLoggedIn: true,
  };
}

export default async function DashboardTrainingSlugPage({
  params,
}: {
  params: { slug: string };
}) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(`/trainings/${params.slug}`)}`,
    );
  }

  const userId = session.user.id;

  try {
    const fromDb = await getPublishedTrainingBySlug(params.slug);
    if (fromDb) {
      const checkout = await checkoutForTraining(
        fromDb.id,
        Number(fromDb.price),
        fromDb.currency || "USD",
        userId,
      );
      return (
        <TrainingProgramPage
          program={toTrainingView(fromDb)}
          checkout={checkout}
          variant="dashboard"
        />
      );
    }
  } catch {
    // fall back to static config
  }

  const program = getTrainingProgram(params.slug);
  if (!program) notFound();

  return (
    <TrainingProgramPage
      program={program}
      checkout={{
        price: Number(program.price) || 0,
        currency: "USD",
        isLoggedIn: true,
        enrolled: false,
      }}
      variant="dashboard"
    />
  );
}
