import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

/**
 * Where uploaded images go. With BLOB_READ_WRITE_TOKEN set (Vercel Blob,
 * production) the file goes to Blob and the public Blob URL comes back.
 * Without it, in development only, the file is written to public/uploads so
 * the editor works offline; that folder is gitignored.
 */

export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export function hasBlobStorage(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/** URL-safe, readable file name: "Hồ Lắk.JPG" → "ho-lak". */
export function fileStem(name: string): string {
  return (
    name
      .replace(/\.[a-z0-9]+$/i, "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "image"
  );
}

export async function saveImage(data: Buffer | ArrayBuffer, originalName: string, contentType: string): Promise<string> {
  const ext = IMAGE_TYPES[contentType];
  if (!ext) throw new Error(`unsupported_type:${contentType}`);
  const name = `${fileStem(originalName)}-${randomBytes(4).toString("hex")}.${ext}`;
  const body = Buffer.isBuffer(data) ? data : Buffer.from(data);

  if (hasBlobStorage()) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`posts/${name}`, body, { access: "public", contentType });
    return blob.url;
  }

  if (process.env.VERCEL_ENV) throw new Error("BLOB_READ_WRITE_TOKEN is not set");
  const dir = join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), body);
  return `/uploads/${name}`;
}
