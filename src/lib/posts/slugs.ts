import { and, eq, lte, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

/**
 * How long a fetched slug list is trusted for hits. A miss is always checked
 * against the database (one indexed lookup), so a post published a second ago
 * never 404s; the proxy runs in its own module instance, so clearing this
 * cache from an admin action can't reach it.
 */
const TTL_MS = 30_000;

let cache: { slugs: ReadonlySet<string>; fetchedAt: number } | null = null;
let inflight: Promise<ReadonlySet<string>> | null = null;

const isPublic = () => and(eq(schema.posts.status, "published"), lte(schema.posts.publishedAt, sql`now()`));

async function fetchSlugs(): Promise<ReadonlySet<string>> {
  const db = await getDb();
  const { posts } = schema;
  const rows = await db.select({ slug: posts.slug }).from(posts).where(isPublic());
  const slugs = new Set(rows.map((r) => r.slug));
  cache = { slugs, fetchedAt: Date.now() };
  return slugs;
}

export function clearSlugCache() {
  cache = null;
}

/**
 * Whether a public post has this slug. Used by src/proxy.ts to 404 unknown
 * article URLs before they reach the router: a notFound() from inside the
 * matched article route renders as a client-side error shell, not real HTML.
 *
 * Hits come from an in-memory slug list refreshed at most every TTL_MS. Fails
 * open: if the database can't be reached the request goes through and the
 * article page does its own 404.
 */
export async function postExists(slug: string): Promise<boolean> {
  try {
    if (!cache || Date.now() - cache.fetchedAt >= TTL_MS) {
      inflight ??= fetchSlugs().finally(() => {
        inflight = null;
      });
      await inflight;
    }
    if (cache?.slugs.has(slug)) return true;

    const db = await getDb();
    const { posts } = schema;
    const [row] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(isPublic(), eq(posts.slug, slug)))
      .limit(1);
    return Boolean(row);
  } catch {
    return true;
  }
}

/**
 * The current slug of the post that used to live at `slug`, if any (the post
 * was renamed in /admin). Only for public posts.
 */
export async function renamedTo(slug: string): Promise<string | null> {
  try {
    const db = await getDb();
    const { posts, postRedirects } = schema;
    const [row] = await db
      .select({ slug: posts.slug })
      .from(postRedirects)
      .innerJoin(posts, eq(posts.id, postRedirects.postId))
      .where(and(eq(postRedirects.fromSlug, slug), isPublic()))
      .limit(1);
    return row?.slug ?? null;
  } catch {
    return null;
  }
}
