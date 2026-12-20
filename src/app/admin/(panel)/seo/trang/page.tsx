import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { getSiteCrawl, pageEditorContext } from "@/lib/admin/site-audit";
import { getLinkTargets } from "@/lib/posts/link-targets";
import { isArticlePath } from "@/features/admin/seo/analyze";
import { siteUrl } from "@/lib/i18n/routes";
import { DEFAULT_PAGE_SETTINGS } from "@/features/admin/seo/page-audit";
import { PageSeoEditor } from "@/features/admin/seo/page-seo-editor";
import { savePageSeo } from "../actions";

export const metadata: Metadata = { title: "SEO trang" };

type Props = { searchParams: Promise<{ path?: string; saved?: string }> };

/** /admin/seo/trang?path=/thue-xe/thue-xe-7-cho: one coded page's SEO settings. */
export default async function PageSeoPage({ searchParams }: Props) {
  await requireUser();
  const { path, saved } = await searchParams;
  if (!path?.startsWith("/") || isArticlePath(path)) notFound();

  const db = await getDb();
  const [crawl, posts, linkTargets, rows] = await Promise.all([
    getSiteCrawl(),
    db.select().from(schema.posts),
    getLinkTargets(),
    db.select().from(schema.pageSeo).catch(() => []),
  ]);
  const row = rows.find((r) => r.path === path);
  const { data, siblings } = pageEditorContext(crawl, path, posts, rows);
  if (!data && !row) notFound();

  const initial = row
    ? { kind: row.kind, focusKeyword: row.focusKeyword, seoTitle: row.seoTitle, metaDescription: row.metaDescription }
    : DEFAULT_PAGE_SETTINGS;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <Link href="/admin/seo" className="text-sm text-gray-500 hover:text-gray-900">
        ← SEO các trang
      </Link>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">{path}</h1>
        <a href={`${siteUrl}${path === "/" ? "" : path}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-forest-700 hover:underline">
          Mở trang <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </div>
      {saved && <p className="rounded-lg bg-forest-50 px-4 py-2 text-sm text-forest-700">Đã lưu. Trang trên web cập nhật ở lượt xem tiếp theo.</p>}
      {/* key: a save resets the form to what was stored. */}
      <PageSeoEditor
        key={row?.updatedAt.toISOString() ?? "new"}
        path={path}
        data={data}
        siblings={siblings}
        knownPaths={linkTargets.map((t) => t.href)}
        initial={initial}
        suggested={{ title: row?.suggestedTitle ?? "", description: row?.suggestedDescription ?? "" }}
        saved={Boolean(saved)}
        action={savePageSeo}
      />
    </div>
  );
}
