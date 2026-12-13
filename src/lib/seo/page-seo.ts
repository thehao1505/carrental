import "server-only";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { getDb, schema } from "@/db";

/**
 * SEO settings of the coded pages, edited in /admin/seo (table page_seo).
 * Pages read them while building their metadata; saving in /admin
 * revalidates PAGE_SEO_TAG, which rebuilds every page that read them.
 */

export const PAGE_SEO_TAG = "page-seo";

export type PageSeoRow = typeof schema.pageSeo.$inferSelect;

/**
 * All rows, cached. Never throws: before the migration has run, or if the
 * database is down, pages fall back to their coded copy. The hourly
 * revalidate lets them pick the table up on their own after a migration.
 */
export const getPageSeoRows = unstable_cache(
  async (): Promise<PageSeoRow[]> => {
    try {
      const db = await getDb();
      return await db.select().from(schema.pageSeo);
    } catch {
      return [];
    }
  },
  ["page-seo", "v1"],
  { tags: [PAGE_SEO_TAG], revalidate: 3600 },
);

/**
 * A page's metadata with the title and description set in /admin applied.
 * An empty field keeps what the page's code wrote. The title replaces the
 * whole <title> (no site suffix added); the description also feeds the
 * sharing preview, so Facebook and Zalo show the same text as Google.
 */
export async function withPageSeo(publicPath: string | null, metadata: Metadata): Promise<Metadata> {
  if (!publicPath) return metadata;
  const row = (await getPageSeoRows()).find((r) => r.path === publicPath);
  if (!row) return metadata;
  const title = row.seoTitle.trim();
  const description = row.metaDescription.trim();
  if (!title && !description) return metadata;
  return {
    ...metadata,
    ...(title ? { title: { absolute: title } } : {}),
    ...(description
      ? {
          description,
          ...(metadata.openGraph ? { openGraph: { ...metadata.openGraph, description } } : {}),
          ...(metadata.twitter ? { twitter: { ...metadata.twitter, description } } : {}),
        }
      : {}),
  };
}
