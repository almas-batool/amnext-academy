/** Client-side resize + compress for profile avatars. */

const AVATAR_MAX_EDGE = 1024;
const AVATAR_TARGET_BYTES = 900 * 1024; // stay under typical 1–2 MB API caps
const AVATAR_SOURCE_MAX_BYTES = 20 * 1024 * 1024; // allow phone photos up to 20 MB

export function avatarSourceLimitBytes() {
  return AVATAR_SOURCE_MAX_BYTES;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Resize and compress an image for avatar upload.
 * GIFs stay as-is if already small enough; otherwise converted to JPEG.
 */
export async function compressAvatarImage(file: File): Promise<File> {
  if (file.size > AVATAR_SOURCE_MAX_BYTES) {
    throw new Error("Keep the original photo under 20 MB.");
  }

  // Tiny images already fine — skip work
  if (file.size <= AVATAR_TARGET_BYTES && file.type !== "image/gif") {
    const img = await loadImage(file);
    if (img.width <= AVATAR_MAX_EDGE && img.height <= AVATAR_MAX_EDGE) {
      return file;
    }
  }

  const img = await loadImage(file);
  const scale = Math.min(1, AVATAR_MAX_EDGE / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not process image");
  ctx.drawImage(img, 0, 0, width, height);

  const preferWebp = file.type === "image/webp";
  const mime = preferWebp ? "image/webp" : "image/jpeg";
  const ext = preferWebp ? "webp" : "jpg";

  let quality = 0.9;
  let blob = await canvasToBlob(canvas, mime, quality);
  while (blob && blob.size > AVATAR_TARGET_BYTES && quality > 0.45) {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, mime, quality);
  }

  if (!blob) throw new Error("Could not compress image");

  const base = file.name.replace(/\.[^.]+$/, "") || "avatar";
  return new File([blob], `${base}.${ext}`, { type: mime, lastModified: Date.now() });
}
