import { Prisma, TrainingFormat, TrainingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type {
  TrainingModule,
  TrainingProgram as TrainingProgramView,
  TrainingSkillGroup,
} from "@/config/training-programs";
import { resolveTrainingSlug } from "@/config/training-programs";

export type TrainingRecord = {
  id: string;
  slug: string;
  title: string;
  category: string;
  headline: string;
  quote: string;
  format: TrainingFormat;
  price: Prisma.Decimal | number;
  currency: string;
  status: TrainingStatus;
  durationMonths: number | null;
  highlights: unknown;
  skills: unknown;
  modules: unknown;
  ctaLabel: string;
  sortOrder: number;
};

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function asModules(value: unknown): TrainingModule[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as { title?: unknown; items?: unknown };
      if (typeof row.title !== "string") return null;
      return { title: row.title, items: asStringArray(row.items) };
    })
    .filter((item): item is TrainingModule => !!item);
}

function asSkills(value: unknown): TrainingSkillGroup[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as { title?: unknown; items?: unknown };
      if (typeof row.title !== "string") return null;
      return { title: row.title, items: asStringArray(row.items) };
    })
    .filter((item): item is TrainingSkillGroup => !!item);
}

export function toTrainingView(record: TrainingRecord): TrainingProgramView {
  return {
    slug: record.slug,
    title: record.title,
    category: record.category,
    headline: record.headline,
    quote: record.quote,
    price: Number(record.price),
    highlights: asStringArray(record.highlights),
    skills: asSkills(record.skills),
    modules: asModules(record.modules),
    ctaLabel: record.ctaLabel || "Enroll",
  };
}

function hasDatabaseUrl() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export async function listPublishedTrainings() {
  if (!hasDatabaseUrl()) return [];
  try {
    return await prisma.trainingProgram.findMany({
      where: { status: TrainingStatus.PUBLISHED },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    });
  } catch (error) {
    console.error("listPublishedTrainings failed:", error);
    return [];
  }
}

export async function getPublishedTrainingBySlug(slug: string) {
  if (!hasDatabaseUrl()) return null;
  try {
    const resolved = resolveTrainingSlug(slug);
    const exact = await prisma.trainingProgram.findFirst({
      where: { slug: resolved, status: TrainingStatus.PUBLISHED },
    });
    if (exact) return exact;

    // Case-insensitive / legacy slug fallback for payment links from email.
    const published = await prisma.trainingProgram.findMany({
      where: { status: TrainingStatus.PUBLISHED },
    });
    return (
      published.find((row) => row.slug.toLowerCase() === resolved) ??
      published.find((row) => row.slug.toLowerCase() === slug.trim().toLowerCase()) ??
      null
    );
  } catch (error) {
    console.error("getPublishedTrainingBySlug failed:", error);
    return null;
  }
}

export async function listAllTrainings() {
  return prisma.trainingProgram.findMany({
    include: { _count: { select: { enrollments: true } } },
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });
}

export function inferTrainingFormat(slug: string, title: string): TrainingFormat {
  const text = `${slug} ${title}`.toLowerCase();
  if (text.includes("one-to-one") || text.includes("one to one") || text.includes("1-on-1")) {
    return "ONE_TO_ONE";
  }
  if (text.includes("batch") || text.includes("group")) {
    return "BATCH";
  }
  return "OTHER";
}

export function inferTrainingPrice(highlights: string[]): number {
  for (const line of highlights) {
    const match = line.match(/\$([0-9][0-9,]*)/);
    if (match) return Number(match[1].replace(/,/g, ""));
  }
  return 0;
}
