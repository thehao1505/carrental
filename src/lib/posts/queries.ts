import "server-only";
import { unstable_cache } from "next/cache";
import { and, count, desc, eq, lte, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { PostBody } from "@/db/schema";

/**
 * Public reads of news posts. Everything here is cached under the `posts` tag;
 * saving a post in /admin revalidates it, so edits show at once. The 5 minute
 * revalidate is only there so a scheduled post appears close to its time.
 *
 * A post is public when it is published and its publish time has passed.
 * Dates come back as ISO strings because the cache stores JSON.
 */

export const POSTS_TAG = "posts";
const REVALIDATE = 300;

export type PostSummary = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string | null;
  coverAlt: string;
  publishedAt: string;
  updatedAt: string;
};

export type PostFull = PostSummary & { body: PostBody };

const { posts } = schema;

const isPublic = () => and(eq(posts.status, "published"), lte(posts.publishedAt, sql`now()`));

const summaryColumns = {
  id: posts.id,
  slug: posts.slug,
  title: posts.title,
  excerpt: posts.excerpt,
  coverUrl: posts.coverUrl,
  coverAlt: posts.coverAlt,
  publishedAt: posts.publishedAt,
  updatedAt: posts.updatedAt,
};

type SummaryRow = {
  [K in keyof typeof summaryColumns]: K extends "publishedAt" ? Date | null : K extends "updatedAt" ? Date : PostSummary[K];
};

function toSummary(row: SummaryRow): PostSummary {
  return {
    ...row,
    publishedAt: (row.publishedAt ?? row.updatedAt).toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const cached = <A extends unknown[], R>(key: string, fn: (...args: A) => Promise<R>) =>
  unstable_cache(fn, ["posts", key], { tags: [POSTS_TAG], revalidate: REVALIDATE });

/** Newest first. */
export const getPublishedPosts = cached("list", async (offset: number, limit: number): Promise<PostSummary[]> => {
  const db = await getDb();
  const rows = await db
    .select(summaryColumns)
    .from(posts)
    .where(isPublic())
    .orderBy(desc(posts.publishedAt))
    .offset(offset)
    .limit(limit);
  return rows.map(toSummary);
});

export const countPublishedPosts = cached("count", async (): Promise<number> => {
  const db = await getDb();
  const [row] = await db.select({ n: count() }).from(posts).where(isPublic());
  return row?.n ?? 0;
});

export const getPostBySlug = cached("bySlug", async (slug: string): Promise<PostFull | null> => {
  const db = await getDb();
  const [row] = await db
    .select({ ...summaryColumns, body: posts.body })
    .from(posts)
    .where(and(isPublic(), eq(posts.slug, slug)))
    .limit(1);
  if (!row) return null;
  const { body, ...summary } = row;
  return { ...toSummary(summary), body };
});

/** Every public post except one, for "related posts". */
export const getOtherPosts = cached("others", async (slug: string): Promise<PostSummary[]> => {
  const db = await getDb();
  const rows = await db
    .select(summaryColumns)
    .from(posts)
    .where(and(isPublic(), ne(posts.slug, slug)))
    .orderBy(desc(posts.publishedAt));
  return rows.map(toSummary);
});

export const getAllPublicSlugs = cached("slugs", async (): Promise<string[]> => {
  const db = await getDb();
  const rows = await db.select({ slug: posts.slug }).from(posts).where(isPublic());
  return rows.map((r) => r.slug);
});
