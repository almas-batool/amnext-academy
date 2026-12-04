import { NextRequest, NextResponse } from "next/server";
import { TrainingFormat, TrainingStatus } from "@prisma/client";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listAllTrainings } from "@/lib/trainings";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function GET() {
  const session = await getAuthSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await listAllTrainings();
  return NextResponse.json({
    data: data.map((item) => ({
      ...item,
      price: Number(item.price),
      enrollmentCount: item._count.enrollments,
    })),
  });
}

export async function POST(req: NextRequest) {
  const session = await getAuthSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const title = String(body.title ?? "").trim();
  const slug = slugify(String(body.slug ?? title));
  const category = String(body.category ?? "Training").trim();
  const headline = String(body.headline ?? title).trim();
  const quote = String(body.quote ?? "").trim();
  const price = Number(body.price ?? 0);
  const format = (Object.values(TrainingFormat) as string[]).includes(body.format)
    ? (body.format as TrainingFormat)
    : TrainingFormat.OTHER;
  const status = (Object.values(TrainingStatus) as string[]).includes(body.status)
    ? (body.status as TrainingStatus)
    : TrainingStatus.DRAFT;
  const highlights = Array.isArray(body.highlights)
    ? body.highlights.filter((item: unknown) => typeof item === "string")
    : String(body.highlightsText ?? "")
        .split("\n")
        .map((line: string) => line.trim())
        .filter(Boolean);

  if (!title || !slug || !quote || !Number.isFinite(price) || price < 0) {
    return NextResponse.json({ error: "Title, slug, quote, and valid price are required" }, { status: 400 });
  }

  const exists = await prisma.trainingProgram.findUnique({ where: { slug } });
  if (exists) {
    return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
  }

  const data = await prisma.trainingProgram.create({
    data: {
      title,
      slug,
      category,
      headline,
      quote,
      format,
      price,
      status,
      highlights,
      skills: [],
      modules: [],
      ctaLabel: String(body.ctaLabel ?? "Enroll"),
      durationMonths: body.durationMonths ? Number(body.durationMonths) : null,
    },
  });

  return NextResponse.json({ data: { ...data, price: Number(data.price) } }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getAuthSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const id = String(body.id ?? "");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const data: Record<string, unknown> = {};
  if (body.title != null) data.title = String(body.title).trim();
  if (body.headline != null) data.headline = String(body.headline).trim();
  if (body.quote != null) data.quote = String(body.quote).trim();
  if (body.category != null) data.category = String(body.category).trim();
  if (body.ctaLabel != null) data.ctaLabel = String(body.ctaLabel).trim();
  if (body.price != null) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: "Invalid price" }, { status: 400 });
    }
    data.price = price;
  }
  if (body.format != null && (Object.values(TrainingFormat) as string[]).includes(body.format)) {
    data.format = body.format;
  }
  if (body.status != null && (Object.values(TrainingStatus) as string[]).includes(body.status)) {
    data.status = body.status;
  }
  if (body.durationMonths !== undefined) {
    data.durationMonths = body.durationMonths === "" || body.durationMonths == null
      ? null
      : Number(body.durationMonths);
  }
  if (body.highlightsText != null) {
    data.highlights = String(body.highlightsText)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }
  if (Array.isArray(body.highlights)) {
    data.highlights = body.highlights.filter((item: unknown) => typeof item === "string");
  }

  const updated = await prisma.trainingProgram.update({
    where: { id },
    data,
  });

  return NextResponse.json({ data: { ...updated, price: Number(updated.price) } });
}
