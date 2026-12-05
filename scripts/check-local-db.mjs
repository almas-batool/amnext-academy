import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

function loadEnv(path) {
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#") || !t.includes("=")) continue;
      const i = t.indexOf("=");
      const key = t.slice(0, i).trim();
      const val = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {}
}

loadEnv(".env.local");
loadEnv(".env");

const url = process.env.DATABASE_URL || "";
if (!url) {
  console.log(JSON.stringify({ ok: false, error: "no DATABASE_URL" }));
  process.exit(1);
}

try {
  const normalized = url.replace(/^postgresql:/, "http:").replace(/^postgres:/, "http:");
  const u = new URL(normalized);
  console.log(JSON.stringify({ host: u.hostname }));
} catch {
  console.log(JSON.stringify({ host: "unparsed" }));
}

const prisma = new PrismaClient();
try {
  const [trainings, users] = await Promise.all([
    prisma.trainingProgram.count(),
    prisma.user.count(),
  ]);
  console.log(JSON.stringify({ ok: true, trainings, users }));
} catch (e) {
  console.log(
    JSON.stringify({
      ok: false,
      error: String(e?.message || e).slice(0, 200),
    }),
  );
} finally {
  await prisma.$disconnect();
}
