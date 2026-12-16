// ─────────────────────────────────────────────────────────────
//  POST /api/profile/avatar — upload profile image to R2
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadToR2 } from "@/lib/services/storage.service";
import { nanoid } from "nanoid";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB after client compress (source can be larger)

export async function POST(req: NextRequest) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file is required" }, { status: 400 });
  }

  if (!ALLOWED.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPEG, PNG, WebP, or GIF images are allowed" },
      { status: 400 },
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be 5 MB or smaller after optimization" },
      { status: 400 },
    );
  }

  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : file.type === "image/gif"
          ? "gif"
          : "jpg";

  const key = `avatars/${session.user.id}/${nanoid(12)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  let url: string;
  try {
    url = await uploadToR2(key, buffer, file.type);
  } catch (error) {
    console.error("[profile/avatar] upload failed", error);
    return NextResponse.json(
      { error: "Failed to upload image. Check storage configuration." },
      { status: 502 },
    );
  }

  await Promise.all([
    prisma.user.update({
      where: { id: session.user.id },
      data: { image: url },
    }),
    prisma.profile.upsert({
      where: { userId: session.user.id },
      update: { avatar: url },
      create: {
        userId: session.user.id,
        avatar: url,
        xp: 0,
        level: 1,
        streak: 0,
      },
    }),
  ]);

  return NextResponse.json({ data: { image: url } });
}
