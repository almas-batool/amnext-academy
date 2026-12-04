import { PrismaClient } from "@prisma/client";
import { TRAINING_PROGRAMS } from "../src/config/training-programs";
import { inferTrainingFormat, inferTrainingPrice } from "../src/lib/trainings";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding training programs...");

  for (const [index, program] of TRAINING_PROGRAMS.entries()) {
    const price =
      typeof program.price === "number" && Number.isFinite(program.price)
        ? program.price
        : inferTrainingPrice(program.highlights);
    const format = inferTrainingFormat(program.slug, program.title);
    const durationMatch = program.highlights
      .join(" ")
      .match(/(\d+)\s*-?\s*Month/i);
    const durationMonths = durationMatch ? Number(durationMatch[1]) : null;

    await prisma.trainingProgram.upsert({
      where: { slug: program.slug },
      update: {
        title: program.title,
        category: program.category,
        headline: program.headline,
        quote: program.quote,
        format,
        price,
        currency: "USD",
        status: "PUBLISHED",
        durationMonths,
        highlights: program.highlights,
        skills: program.skills ?? [],
        modules: program.modules,
        ctaLabel: program.ctaLabel ?? "Enroll",
        sortOrder: index + 1,
      },
      create: {
        slug: program.slug,
        title: program.title,
        category: program.category,
        headline: program.headline,
        quote: program.quote,
        format,
        price,
        currency: "USD",
        status: "PUBLISHED",
        durationMonths,
        highlights: program.highlights,
        skills: program.skills ?? [],
        modules: program.modules,
        ctaLabel: program.ctaLabel ?? "Enroll",
        sortOrder: index + 1,
      },
    });
    console.log(`  ✓ ${program.slug} ($${price})`);
  }

  console.log(`Done. ${TRAINING_PROGRAMS.length} trainings upserted.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
