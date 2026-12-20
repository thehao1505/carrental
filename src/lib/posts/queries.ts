import "server-only";
import { unstable_cache } from "next/cache";
import { and, count, desc, eq, lte, ne, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { PostBody } from "@/db/schema";
import type { Locale } from "@/lib/i18n/config";

/**
 * Public reads of news posts. Everything here is cached under the `posts` tag;
 * saving a post in /admin revalidates it, so edits show at once. The 5 minute
 * revalidate is only there so a scheduled post appears close to its time.
 *
 * A post is public when it is published and its publish time has passed.
 * Dates come back as ISO strings because the cache stores JSON. Posts marked
 * noindex are still listed on /tin-tuc; sitemap and llms.txt filter them out.
 *
 * Every read takes a locale: Vietnamese posts are the originals, English ones
 * are their translations (posts.translation_of) and are listed on /en/news
 * only. A translation is public on its own status, whatever the original's.
 */

export const POSTS_TAG = "posts";
const REVALIDATE = 300;

export type PostSummary = {
  id: number;
  locale: Locale;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string | null;
  coverAlt: string;
  publishedAt: string;
  updatedAt: string;
  noindex: boolean;
};

export type PostFull = PostSummary & { body: PostBody; seoTitle: string; metaDescription: string; focusKeyword: string };

const { posts } = schema;

const isPublic = () => and(eq(posts.status, "published"), lte(posts.publishedAt, sql`now()`));
const isPublicIn = (locale: Locale) => and(isPublic(), eq(posts.locale, locale));

const summaryColumns = {
  id: posts.id,
  locale: posts.locale,
  slug: posts.slug,
  title: posts.title,
  excerpt: posts.excerpt,
  coverUrl: posts.coverUrl,
  coverAlt: posts.coverAlt,
  publishedAt: posts.publishedAt,
  updatedAt: posts.updatedAt,
  noindex: posts.noindex,
};

type SummaryRow = {
  [K in keyof typeof summaryColumns]: K extends "publishedAt" ? Date | null : K extends "updatedAt" ? Date : PostSummary[K & keyof PostSummary];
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
export const getPublishedPosts = cached("list", async (locale: Locale, offset: number, limit: number): Promise<PostSummary[]> => {
  const db = await getDb();
  const rows = await db
    .select(summaryColumns)
    .from(posts)
    .where(isPublicIn(locale))
    .orderBy(desc(posts.publishedAt))
    .offset(offset)
    .limit(limit);
  return rows.map(toSummary);
});

export const countPublishedPosts = cached("count", async (locale: Locale): Promise<number> => {
  const db = await getDb();
  const [row] = await db.select({ n: count() }).from(posts).where(isPublicIn(locale));
  return row?.n ?? 0;
});

export const getPostBySlug = cached("bySlug", async (locale: Locale, slug: string): Promise<PostFull | null> => {
  const db = await getDb();
  const [row] = await db
    .select({ ...summaryColumns, body: posts.body, seoTitle: posts.seoTitle, metaDescription: posts.metaDescription, focusKeyword: posts.focusKeyword })
    .from(posts)
    .where(and(isPublicIn(locale), eq(posts.slug, slug)))
    .limit(1);
  if (!row) return null;
  const { body, seoTitle, metaDescription, focusKeyword, ...summary } = row;
  return { ...toSummary(summary), body, seoTitle, metaDescription, focusKeyword };
});

/** Every public post except one, for "related posts". */
export const getOtherPosts = cached("others", async (locale: Locale, slug: string): Promise<PostSummary[]> => {
  const db = await getDb();
  const rows = await db
    .select(summaryColumns)
    .from(posts)
    .where(and(isPublicIn(locale), ne(posts.slug, slug)))
    .orderBy(desc(posts.publishedAt));
  return rows.map(toSummary);
});

/**
 * The public versions of one article in every locale, e.g. { vi: "abc",
 * en: "abc-en" }, for hreflang and the language switcher. Only versions that
 * are public and indexable, so we never point Google at a draft or a noindex page.
 */
export const getPostVersions = cached("versions", async (postId: number): Promise<Partial<Record<Locale, string>>> => {
  const db = await getDb();
  const [self] = await db.select({ id: posts.id, translationOf: posts.translationOf }).from(posts).where(eq(posts.id, postId)).limit(1);
  if (!self) return {};
  const originalId = self.translationOf ?? self.id;
  const rows = await db
    .select({ locale: posts.locale, slug: posts.slug })
    .from(posts)
    .where(and(isPublic(), eq(posts.noindex, false), or(eq(posts.id, originalId), eq(posts.translationOf, originalId))));
  return Object.fromEntries(rows.map((r) => [r.locale, r.slug]));
});
