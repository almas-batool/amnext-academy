import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

function loadProdDatabaseUrl() {
  const raw = readFileSync(".env.production.local", "utf8").trim();
  const match = raw.match(/^DATABASE_URL\s*=\s*(.+)$/m);
  if (!match) throw new Error("DATABASE_URL missing in .env.production.local");
  return match[1].trim().replace(/^["']|["']$/g, "");
}

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME?.trim() || "Admin";

if (!email || !password) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD");
  process.exit(1);
}

process.env.DATABASE_URL = loadProdDatabaseUrl();
const prisma = new PrismaClient();

const passwordHash = await bcrypt.hash(password, 12);

const user = await prisma.user.upsert({
  where: { email },
  update: {
    name,
    passwordHash,
    role: Role.ADMIN,
    emailVerified: true,
    verifyToken: null,
    resetToken: null,
    resetExpiry: null,
  },
  create: {
    email,
    name,
    passwordHash,
    role: Role.ADMIN,
    emailVerified: true,
    profile: { create: { xp: 0, level: 1, streak: 0 } },
  },
  include: { profile: true },
});

if (!user.profile) {
  await prisma.profile.create({
    data: { userId: user.id, xp: 0, level: 1, streak: 0 },
  });
}

console.log(
  JSON.stringify(
    {
      ok: true,
      id: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
    },
    null,
    2,
  ),
);

await prisma.$disconnect();
