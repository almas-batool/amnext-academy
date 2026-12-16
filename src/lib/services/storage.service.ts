// ─────────────────────────────────────────────────────────────
//  src/lib/services/storage.service.ts
//  Cloudflare R2 when configured; local public/uploads fallback for dev.
// ─────────────────────────────────────────────────────────────

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export function isR2Configured() {
  return !!(
    process.env.R2_ACCOUNT_ID?.trim() &&
    process.env.R2_ACCESS_KEY_ID?.trim() &&
    process.env.R2_SECRET_ACCESS_KEY?.trim() &&
    process.env.R2_PUBLIC_URL?.trim()
  );
}

function getS3() {
  return new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
}

const BUCKET = process.env.R2_BUCKET ?? "AMNext Academy";

async function uploadLocally(
  key: string,
  body: Buffer | Uint8Array | string,
): Promise<string> {
  const safeKey = key.replace(/^\/+/, "").replace(/\.\./g, "");
  const filePath = join(process.cwd(), "public", "uploads", safeKey);
  await mkdir(dirname(filePath), { recursive: true });
  const data =
    typeof body === "string" ? Buffer.from(body) : Buffer.from(body);
  await writeFile(filePath, data);
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    process.env.NEXTAUTH_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  return `${base}/uploads/${safeKey}`;
}

/** Upload a buffer and return the public URL (R2 or local /uploads). */
export async function uploadToR2(
  key: string,
  body: Buffer | Uint8Array | string,
  contentType: string,
): Promise<string> {
  if (!isR2Configured()) {
    return uploadLocally(key, body);
  }

  const s3 = getS3();
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
  return `${process.env.R2_PUBLIC_URL!.replace(/\/$/, "")}/${key}`;
}

/** Generate a pre-signed URL for client-side upload. */
export async function getUploadPresignedUrl(
  key: string,
  contentType: string,
  expiresIn = 3600,
): Promise<string> {
  if (!isR2Configured()) {
    throw new Error(
      "R2 is not configured. Set R2_* env vars for presigned uploads, or use server-side uploadToR2 (local fallback).",
    );
  }
  const s3 = getS3();
  return getSignedUrl(
    s3,
    new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: contentType }),
    { expiresIn },
  );
}

/** Generate a pre-signed read URL for private objects. */
export async function getReadPresignedUrl(
  key: string,
  expiresIn = 3600,
): Promise<string> {
  if (!isR2Configured()) {
    const base =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      "http://localhost:3000";
    return `${base}/uploads/${key.replace(/^\/+/, "")}`;
  }
  const s3 = getS3();
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: BUCKET, Key: key }),
    { expiresIn },
  );
}

/** Delete an object from R2 (no-op locally if file missing). */
export async function deleteFromR2(key: string): Promise<void> {
  if (!isR2Configured()) return;
  const s3 = getS3();
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}
