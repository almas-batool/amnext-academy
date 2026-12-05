import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

function loadEnvFile(path) {
  try {
    const raw = readFileSync(path, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const i = t.indexOf("=");
      if (i < 0) continue;
      const key = t.slice(0, i).trim();
      let val = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    // ignore
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL missing");
  process.exit(1);
}

const prisma = new PrismaClient();

async function upsertUser({ email, password, name, role }) {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role,
      emailVerified: true,
      verifyToken: null,
      resetToken: null,
      resetExpiry: null,
    },
    create: {
      email,
      name,
      passwordHash,
      role,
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
  return user;
}

const admin = await upsertUser({
  email: "furqhanbatuwah@gmail.com",
  password: "Promode@123",
  name: "Furqhan Admin",
  role: Role.ADMIN,
});

const student = await upsertUser({
  email: "furqhanbinmoosaptr@gmail.com",
  password: "Promode@1234",
  name: "Furqhan Student",
  role: Role.STUDENT,
});

const training = await prisma.trainingProgram.findFirst({
  where: { slug: "forward-deployed-engineer-9-month-batch", status: "PUBLISHED" },
});

let enrollment = null;
if (training) {
  enrollment = await prisma.trainingEnrollment.upsert({
    where: {
      userId_trainingId: { userId: student.id, trainingId: training.id },
    },
    update: { paidAmount: 1000 },
    create: {
      userId: student.id,
      trainingId: training.id,
      paidAmount: 1000,
    },
  });
}

const trainings = await prisma.trainingProgram.count({
  where: { status: "PUBLISHED" },
});

console.log(
  JSON.stringify(
    {
      ok: true,
      admin: admin.email,
      student: student.email,
      publishedTrainings: trainings,
      sampleEnrollment: enrollment
        ? {
            training: training?.slug,
            paidAmount: Number(enrollment.paidAmount),
            listPrice: training ? Number(training.price) : null,
          }
        : null,
    },
    null,
    2,
  ),
);

await prisma.$disconnect();
