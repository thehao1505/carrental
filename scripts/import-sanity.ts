/**
 * One-off import of the news posts from Sanity into the site's own database.
 *
 *   npm run posts:import-sanity            # skip posts already imported
 *   npm run posts:import-sanity -- --force # re-import and overwrite them
 *   npm run posts:import-sanity -- --keep-sanity-urls  # don't copy images
 *
 * Reads the public Sanity HTTP API (no token, published documents only),
 * converts Portable Text to the Tiptap JSON the /admin editor uses, and copies
 * every image to our own storage (Vercel Blob when BLOB_READ_WRITE_TOKEN is
 * set, public/uploads otherwise). Slugs, publish dates and last-edited dates
 * carry over unchanged so URLs and sitemap dates stay the same.
 *
 * Local PGlite: stop `npm run dev` first; two processes can't share it.
 */
import { eq } from "drizzle-orm";
import { getDb, schema } from "../src/db/client";
import { hasBlobStorage, saveImage } from "../src/lib/admin/storage";

const PROJECT = "uwsrzhrh";
const DATASET = "production";
const QUERY = `*[_type == "post" && defined(slug.current)] | order(publishedAt asc) {
  _id, _createdAt, _updatedAt, publishedAt, title, "slug": slug.current, excerpt, image, body
}`;

const force = process.argv.includes("--force");
const keepSanityUrls = process.argv.includes("--keep-sanity-urls");

type SanityImage = { _type: "image"; asset?: { _ref: string }; alt?: string };
type Span = { _type: "span"; text: string; marks?: string[] };
type Block = {
  _type: "block";
  _key: string;
  style?: string;
  listItem?: "bullet" | "number";
  level?: number;
  children: Span[];
  markDefs?: { _key: string; _type: string; href?: string }[];
};
type SanityPost = {
  _id: string;
  _createdAt: string;
  _updatedAt: string;
  publishedAt?: string;
  title: string;
  slug: string;
  excerpt?: string;
  image?: SanityImage;
  body?: (Block | (SanityImage & { _key: string }))[];
};

type TNode = { type: string; attrs?: Record<string, unknown>; content?: TNode[]; text?: string; marks?: { type: string; attrs?: Record<string, unknown> }[] };

/** image-<hash>-<w>x<h>-<ext> → https://cdn.sanity.io/images/<project>/<dataset>/<hash>-<w>x<h>.<ext> */
function assetUrl(ref: string): string {
  const [, id, dims, ext] = ref.split("-");
  return `https://cdn.sanity.io/images/${PROJECT}/${DATASET}/${id}-${dims}.${ext}`;
}

const copied = new Map<string, string>();
async function copyImage(image: SanityImage | undefined, nameHint: string): Promise<string | null> {
  const ref = image?.asset?._ref;
  if (!ref) return null;
  const source = assetUrl(ref);
  if (keepSanityUrls) return source;
  const done = copied.get(source);
  if (done) return done;
  const res = await fetch(source);
  if (!res.ok) throw new Error(`fetch ${source}: ${res.status}`);
  const type = res.headers.get("content-type")?.split(";")[0] ?? "image/jpeg";
  const url = await saveImage(await res.arrayBuffer(), nameHint, type);
  copied.set(source, url);
  return url;
}

function inline(block: Block): TNode[] {
  const links = new Map((block.markDefs ?? []).filter((d) => d._type === "link").map((d) => [d._key, d.href]));
  const out: TNode[] = [];
  for (const span of block.children ?? []) {
    const marks: TNode["marks"] = [];
    for (const m of span.marks ?? []) {
      if (m === "strong") marks.push({ type: "bold" });
      else if (m === "em") marks.push({ type: "italic" });
      else if (m === "underline") marks.push({ type: "underline" });
      else if (m === "strike-through") marks.push({ type: "strike" });
      else if (m === "code") marks.push({ type: "code" });
      else if (links.get(m)) marks.push({ type: "link", attrs: { href: links.get(m) } });
    }
    span.text.split("\n").forEach((part, i) => {
      if (i > 0) out.push({ type: "hardBreak" });
      if (part) out.push({ type: "text", text: part, ...(marks.length ? { marks } : {}) });
    });
  }
  return out;
}

function paragraph(block: Block): TNode {
  const content = inline(block);
  return { type: "paragraph", ...(content.length ? { content } : {}) };
}

async function convertBody(body: SanityPost["body"], slug: string): Promise<TNode[]> {
  const out: TNode[] = [];
  // Open lists, outermost first. Each entry is the list node and its level.
  let stack: { list: TNode; level: number; kind: string }[] = [];

  for (const item of body ?? []) {
    if (item._type === "block" && (item as Block).listItem) {
      const block = item as Block;
      const level = block.level ?? 1;
      const kind = block.listItem === "number" ? "orderedList" : "bulletList";
      while (stack.length && (stack[stack.length - 1].level > level || (stack[stack.length - 1].level === level && stack[stack.length - 1].kind !== kind))) {
        stack.pop();
      }
      const top = stack[stack.length - 1];
      if (!top || top.level < level) {
        const list: TNode = { type: kind, content: [] };
        if (top) {
          const lastItem = top.list.content![top.list.content!.length - 1];
          if (lastItem) lastItem.content!.push(list);
          else top.list.content!.push({ type: "listItem", content: [list] });
        } else {
          out.push(list);
        }
        stack.push({ list, level, kind });
      }
      stack[stack.length - 1].list.content!.push({ type: "listItem", content: [paragraph(block)] });
      continue;
    }

    stack = [];
    if (item._type === "image") {
      const img = item as SanityImage;
      const src = await copyImage(img, img.alt || slug);
      if (src) out.push({ type: "image", attrs: { src, alt: img.alt ?? "" } });
      continue;
    }
    if (item._type !== "block") continue;
    const block = item as Block;
    const style = block.style ?? "normal";
    const heading = /^h([1-6])$/.exec(style);
    if (heading) {
      const content = inline(block);
      if (content.length) out.push({ type: "heading", attrs: { level: Math.min(4, Number(heading[1])) }, content });
    } else if (style === "blockquote") {
      out.push({ type: "blockquote", content: [paragraph(block)] });
    } else {
      out.push(paragraph(block));
    }
  }
  return out;
}

async function main() {
  if (!keepSanityUrls && process.env.DATABASE_URL && !hasBlobStorage()) {
    throw new Error("Importing into a real database needs BLOB_READ_WRITE_TOKEN (or pass --keep-sanity-urls).");
  }
  const url = `https://${PROJECT}.api.sanity.io/v2024-01-01/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Sanity query failed: ${res.status}`);
  const { result } = (await res.json()) as { result: SanityPost[] };
  console.log(`Sanity: ${result.length} posts`);

  const db = await getDb();
  const { posts } = schema;
  let imported = 0;
  for (const p of result) {
    const [existing] = await db.select({ id: posts.id }).from(posts).where(eq(posts.sanityId, p._id)).limit(1);
    if (existing && !force) {
      console.log(`  skip  ${p.slug}`);
      continue;
    }
    const values = {
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt ?? "",
      coverUrl: await copyImage(p.image, p.slug),
      coverAlt: p.image?.alt ?? "",
      body: { type: "doc" as const, content: await convertBody(p.body, p.slug) },
      status: "published" as const,
      publishedAt: new Date(p.publishedAt ?? p._createdAt),
      sanityId: p._id,
      createdAt: new Date(p._createdAt),
      updatedAt: new Date(p._updatedAt),
    };
    if (existing) await db.update(posts).set(values).where(eq(posts.id, existing.id));
    else await db.insert(posts).values(values);
    imported++;
    console.log(`  ${existing ? "update" : "add"}   ${p.slug}`);
  }
  console.log(`Done: ${imported} imported, ${copied.size} images copied${hasBlobStorage() ? " to Vercel Blob" : keepSanityUrls ? "" : " to public/uploads"}.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
