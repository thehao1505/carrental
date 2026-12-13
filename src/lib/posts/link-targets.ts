import "server-only";
import { desc, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { LinkTarget } from "@/features/admin/link-dialog";
import { pageSibling, type SeoSibling, type SiblingPost } from "@/features/admin/seo/analyze";
import { getPageSeoRows } from "@/lib/seo/page-seo";
import { serviceLinks } from "@/app/[locale]/news/[slug]/related-services";
import { carRentalPath, carRentalSlugs } from "@/lib/i18n";

const seatLabel: Record<string, string> = {
  "4-seat": "Thuê xe 4 chỗ",
  "7-seat": "Thuê xe 7 chỗ",
  "16-seat": "Thuê xe 16 chỗ",
  "29-seat": "Thuê xe 29 chỗ",
  "45-seat": "Thuê xe 45 chỗ",
  limousine: "Thuê xe limousine",
};

/** Service pages (with their keyword link text), vehicle pages, then published posts. */
export async function getLinkTargets(excludePostId?: number): Promise<LinkTarget[]> {
  const db = await getDb();
  const posts = await db
    .select({ id: schema.posts.id, title: schema.posts.title, slug: schema.posts.slug })
    .from(schema.posts)
    .where(eq(schema.posts.status, "published"))
    .orderBy(desc(schema.posts.publishedAt));

  const seen = new Set<string>();
  const out: LinkTarget[] = [];
  const push = (t: LinkTarget) => {
    if (seen.has(t.href)) return;
    seen.add(t.href);
    out.push(t);
  };
  serviceLinks.forEach((s) => push({ label: s.label, href: s.href, group: "Dịch vụ" }));
  Object.entries(carRentalSlugs).forEach(([id, slugs]) =>
    push({ label: seatLabel[id] ?? id, href: carRentalPath(slugs.vi, "vi"), group: "Dịch vụ" }),
  );
  posts.filter((p) => p.id !== excludePostId).forEach((p) => push({ label: p.title, href: `/tin-tuc/${p.slug}`, group: "Bài viết" }));
  return out;
}

/** The coded pages that target a keyword, for the posts' keyword clash check. */
export async function getPageSiblings(): Promise<SeoSibling[]> {
  return (await getPageSeoRows()).filter((r) => r.kind !== "legal" && r.focusKeyword.trim()).map(pageSibling);
}

/** Every other post, for the editor's duplicate keyword, title and description checks. */
export async function getSeoSiblings(excludePostId?: number): Promise<SiblingPost[]> {
  const db = await getDb();
  const { posts } = schema;
  return db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      seoTitle: posts.seoTitle,
      metaDescription: posts.metaDescription,
      excerpt: posts.excerpt,
      focusKeyword: posts.focusKeyword,
      status: posts.status,
    })
    .from(posts)
    .where(excludePostId ? ne(posts.id, excludePostId) : undefined);
}
