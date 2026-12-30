import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { IMAGE_TYPES, uploadDir } from "@/lib/admin/storage";

/**
 * Images uploaded in /admin or via MCP (src/lib/admin/storage.ts). Next only
 * serves files that were in public/ at build time, so uploads made on the live
 * server are read from UPLOAD_DIR here. next/image fetches them through this
 * route too. Names carry a random suffix, so a file never changes: cache forever.
 */

const TYPE_BY_EXT = Object.fromEntries(Object.entries(IMAGE_TYPES).map(([type, ext]) => [ext, type]));

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const ext = /^[a-z0-9-]{1,120}\.([a-z0-9]{3,4})$/.exec(name)?.[1];
  const type = ext ? TYPE_BY_EXT[ext] : undefined;
  if (!type) return new Response("Not found", { status: 404 });
  try {
    const body = await readFile(join(uploadDir(), name));
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(body.length),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
