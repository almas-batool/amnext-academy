import { notFound } from "next/navigation";
import { TrainingProgramPage } from "@/components/training/training-program-page";
import {
  getTrainingProgram,
  getTrainingProgramSlugs,
} from "@/config/training-programs";

export function generateStaticParams() {
  return getTrainingProgramSlugs().map((slug) => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const program = getTrainingProgram(params.slug);
  return {
    title: program?.title ?? "Training",
    description: program?.quote,
  };
}

export default function TrainingSlugPage({
  params,
}: {
  params: { slug: string };
}) {
  const program = getTrainingProgram(params.slug);
  if (!program) notFound();
  return <TrainingProgramPage program={program} />;
}
