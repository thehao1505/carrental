import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

/**
 * Where uploaded images go: a folder on the server's disk, UPLOAD_DIR
 * (production: a Docker volume, see deploy/docker-compose.yml), else
 * public/uploads in development (gitignored). They are served at /uploads/<name>
 * by src/app/uploads/[name]/route.ts, so files added after the build show up.
 */

export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export function uploadDir(): string {
  return process.env.UPLOAD_DIR || join(process.cwd(), "public", "uploads");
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

  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), body);
  return `/uploads/${name}`;
}
