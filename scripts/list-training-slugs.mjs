import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();
const rows = await p.trainingProgram.findMany({
  select: { slug: true, status: true, title: true },
  orderBy: { sortOrder: "asc" },
});
console.log(JSON.stringify(rows, null, 2));
await p.$disconnect();
