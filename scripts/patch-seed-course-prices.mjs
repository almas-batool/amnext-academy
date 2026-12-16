import { readFileSync, writeFileSync } from "node:fs";

const path = "prisma/seed-courses.ts";
let s = readFileSync(path, "utf8");

s = s.replace(
  /difficulty: Difficulty\.BEGINNER, duration: (\d+), price: \d+/g,
  "difficulty: Difficulty.BEGINNER, duration: $1, price: 5",
);
s = s.replace(
  /difficulty: Difficulty\.INTERMEDIATE, duration: (\d+), price: \d+/g,
  "difficulty: Difficulty.INTERMEDIATE, duration: $1, price: 40",
);

writeFileSync(path, s);
console.log("Patched", path);
