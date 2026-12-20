import "server-only";
import { and, desc, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { LinkTarget } from "@/features/admin/link-dialog";
import { pageSibling, type SeoSibling, type SiblingPost } from "@/features/admin/seo/analyze";
import { getPageSeoRows } from "@/lib/seo/page-seo";
import { serviceLinks } from "@/app/[locale]/news/[slug]/related-services";
import { carRentalPath, carRentalSlugs, postPath, type Locale } from "@/lib/i18n";

const seatLabel: Record<Locale, Record<string, string>> = {
  vi: {
    "4-seat": "Thuê xe 4 chỗ",
    "7-seat": "Thuê xe 7 chỗ",
    "16-seat": "Thuê xe 16 chỗ",
    "29-seat": "Thuê xe 29 chỗ",
    "45-seat": "Thuê xe 45 chỗ",
    limousine: "Thuê xe limousine",
  },
  en: {
    "4-seat": "4-seat car rental",
    "7-seat": "7-seat car rental",
    "16-seat": "16-seat car rental",
    "29-seat": "29-seat car rental",
    "45-seat": "45-seat car rental",
    limousine: "Limousine rental",
  },
};

/**
 * Service pages (with their keyword link text), vehicle pages, then published
 * posts, for the link dialog of a post in `locale`. Without a locale: the
 * Vietnamese pages and the posts of every locale, which is what the SEO
 * checks need to tell a live article link from a dead one.
 */
export async function getLinkTargets(opts: { locale?: Locale; excludePostId?: number } = {}): Promise<LinkTarget[]> {
  const { locale, excludePostId } = opts;
  const pageLocale = locale ?? "vi";
  const db = await getDb();
  const { posts: postsTable } = schema;
  const posts = await db
    .select({ id: postsTable.id, title: postsTable.title, slug: postsTable.slug, locale: postsTable.locale })
    .from(postsTable)
    .where(locale ? and(eq(postsTable.status, "published"), eq(postsTable.locale, locale)) : eq(postsTable.status, "published"))
    .orderBy(desc(postsTable.publishedAt));

  const seen = new Set<string>();
  const out: LinkTarget[] = [];
  const push = (t: LinkTarget) => {
    if (seen.has(t.href)) return;
    seen.add(t.href);
    out.push(t);
  };
  serviceLinks(pageLocale).forEach((s) => push({ label: s.label, href: s.href, group: "Dịch vụ" }));
  Object.entries(carRentalSlugs).forEach(([id, slugs]) =>
    push({ label: seatLabel[pageLocale][id] ?? id, href: carRentalPath(slugs[pageLocale], pageLocale), group: "Dịch vụ" }),
  );
  posts.filter((p) => p.id !== excludePostId).forEach((p) => push({ label: p.title, href: postPath(p.locale, p.slug), group: "Bài viết" }));
  return out;
}

/** The coded pages that target a keyword, for the posts' keyword clash check. */
export async function getPageSiblings(): Promise<SeoSibling[]> {
  return (await getPageSeoRows()).filter((r) => r.kind !== "legal" && r.focusKeyword.trim()).map(pageSibling);
}

/** Every other post in the same locale, for the editor's duplicate keyword, title and description checks. */
export async function getSeoSiblings(locale: Locale, excludePostId?: number): Promise<SiblingPost[]> {
  const db = await getDb();
  const { posts } = schema;
  return db
    .select({
      id: posts.id,
      locale: posts.locale,
      title: posts.title,
      slug: posts.slug,
      seoTitle: posts.seoTitle,
      metaDescription: posts.metaDescription,
      excerpt: posts.excerpt,
      focusKeyword: posts.focusKeyword,
      status: posts.status,
    })
    .from(posts)
    .where(excludePostId ? and(eq(posts.locale, locale), ne(posts.id, excludePostId)) : eq(posts.locale, locale));
}
