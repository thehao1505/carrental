import type { Metadata } from "next";
import { requireLocale, resolveLocale } from "../../locale-params";
import Article, { buildMetadata } from "./article";

type Props = { params: Promise<{ locale: string; slug: string }> };

/**
 * Articles in both locales: /tin-tuc/<slug> serves Vietnamese posts and
 * /en/news/<slug> their English translations. Slugs are unique per locale, and
 * src/proxy.ts 404s a slug that no public post in that locale has.
 */

/**
 * No paths at build time, but declaring this makes the route cacheable: each
 * article renders on its first visit and is then served from the cache until
 * the `posts` tag is revalidated (saving a post in /admin or via MCP) or the
 * 5 minute revalidate in src/lib/posts/queries.ts runs out. Without it the
 * route is fully dynamic and every visit renders the article again.
 */
export function generateStaticParams(): { slug: string }[] {
  return [];
}

/**
 * `generateMetadata` resolves the locale without throwing. A `notFound()` raised
 * during metadata generation runs outside the render tree, so Next falls back to
 * its bare error shell instead of the not-found boundary inside this layout —
 * the page component below is what 404s, and that keeps the site chrome.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  return buildMetadata(resolveLocale(rawLocale), slug);
}

export default async function ArticlePage({ params }: Props) {
  const { locale: rawLocale, slug } = await params;
  return <Article locale={requireLocale(rawLocale)} slug={slug} />;
}
