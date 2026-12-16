import { PrismaClient, Difficulty } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const beginner = await prisma.certification.updateMany({
    where: { difficulty: Difficulty.BEGINNER },
    data: { price: 5 },
  });
  const intermediate = await prisma.certification.updateMany({
    where: { difficulty: Difficulty.INTERMEDIATE },
    data: { price: 40 },
  });

  const counts = await prisma.certification.groupBy({
    by: ["difficulty"],
    _count: { _all: true },
    _min: { price: true },
    _max: { price: true },
  });

  console.log(
    JSON.stringify(
      {
        updated: { beginner: beginner.count, intermediate: intermediate.count },
        byDifficulty: counts,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
