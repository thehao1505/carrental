import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ExternalLink, XCircle } from "lucide-react";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { getSiteCrawl, scoreSite, type AuditedPage } from "@/lib/admin/site-audit";
import { GROUP_LABEL, ISSUE_LABEL, type Check, type CheckGroup } from "@/features/admin/seo/analyze";
import { getLinkTargets } from "@/lib/posts/link-targets";
import { PAGE_KIND_LABEL } from "@/features/admin/seo/page-kinds";
import { dateTime } from "@/features/admin/format";
import { StatTile } from "@/features/admin/analytics/stat-tile";
import { rerunAudit } from "./actions";

export const metadata: Metadata = { title: "SEO các trang" };
// Fetching every page of the site takes a while on a cold cache.
export const maxDuration = 120;

type Props = { searchParams: Promise<{ show?: string }> };

const filters = {
  all: { label: "Tất cả", match: () => true },
  vi: { label: "Trang tiếng Việt", match: (p: AuditedPage) => p.lang === "vi" && p.kind === "page" },
  en: { label: "Trang tiếng Anh", match: (p: AuditedPage) => p.lang === "en" },
  news: { label: "Bài viết", match: (p: AuditedPage) => p.kind === "news" },
} as const;
type FilterKey = keyof typeof filters;

const tone = (n: number) => (n >= 80 ? "bg-emerald-50 text-emerald-800" : n >= 50 ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-800");
const icon = {
  good: <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-label="Đạt" />,
  warn: <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-label="Nên sửa" />,
  bad: <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" aria-label="Chưa đạt" />,
};
const order = { bad: 0, warn: 1, good: 2 };

/** Weight lost by each failing check, so the summary leads with what costs most. */
const cost = (c: Check) => c.weight * (c.status === "bad" ? 1 : c.status === "warn" ? 0.5 : 0);

export default async function SeoPage({ searchParams }: Props) {
  await requireUser();
  const sp = await searchParams;
  const show: FilterKey = sp.show && sp.show in filters ? (sp.show as FilterKey) : "all";
  const db = await getDb();
  const [audit, posts, linkTargets, pageRows] = await Promise.all([
    getSiteCrawl(),
    db.select().from(schema.posts),
    getLinkTargets(),
    // Read fresh, not through the site's cache: a save in the page editor shows here at once.
    db.select().from(schema.pageSeo).catch(() => []),
  ]);
  // Scored on every visit (cheap): posts exactly as in the editor, other
  // pages by the same checklist, all against each other.
  const all = scoreSite(
    audit,
    posts,
    linkTargets.map((t) => t.href),
    pageRows,
  );
  const pages = all.filter(filters[show].match).sort((a, b) => a.score - b.score || a.path.localeCompare(b.path));
  const avg = pages.length ? Math.round(pages.reduce((s, p) => s + p.score, 0) / pages.length) : null;

  // The same problem on many pages usually has one cause (a shared template).
  const common = new Map<string, { label: string; status: Check["status"]; pages: number; cost: number }>();
  for (const p of pages)
    for (const c of p.checks.filter((c) => c.status !== "good")) {
      const prev = common.get(c.id);
      common.set(c.id, {
        label: ISSUE_LABEL[c.id] ?? c.label,
        status: prev?.status === "bad" ? "bad" : c.status,
        pages: (prev?.pages ?? 0) + 1,
        cost: (prev?.cost ?? 0) + cost(c),
      });
    }
  const top = [...common.values()].sort((a, b) => b.cost - a.cost || b.pages - a.pages).slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">SEO các trang</h1>
          <p className="text-sm text-gray-500">
            {all.length} trang trong sitemap, chấm cùng một tiêu chí · tải trang lúc {dateTime(new Date(audit.ranAt))}
          </p>
        </div>
        <form action={rerunAudit}>
          <button type="submit" className="rounded-lg bg-forest-500 px-4 py-2 text-sm font-semibold text-white">
            Chấm lại
          </button>
        </form>
      </div>

      {audit.error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800 ring-1 ring-red-200">Không chấm được: {audit.error}</p>}

      <nav aria-label="Lọc trang" className="flex flex-wrap gap-1 rounded-lg bg-white p-1 ring-1 ring-black/5 sm:w-fit">
        {(Object.keys(filters) as FilterKey[]).map((k) => (
          <Link
            key={k}
            href={k === "all" ? "/admin/seo" : `/admin/seo?show=${k}`}
            aria-current={k === show ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 text-sm ${k === show ? "bg-forest-500 font-medium text-white" : "text-gray-600 hover:bg-gray-50"}`}
          >
            {filters[k].label} <span className="tabular-nums opacity-70">{all.filter(filters[k].match).length}</span>
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Điểm trung bình" value={avg === null ? "—" : `${avg}/100`} />
        <StatTile label="Tốt (từ 80)" value={String(pages.filter((p) => p.score >= 80).length)} />
        <StatTile label="Cần sửa (50–79)" value={String(pages.filter((p) => p.score >= 50 && p.score < 80).length)} />
        <StatTile label="Yếu (dưới 50)" value={String(pages.filter((p) => p.score < 50).length)} />
      </div>

      {top.length > 0 && (
        <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <h2 className="font-semibold">Sửa trước</h2>
          <p className="mb-3 text-sm text-gray-500">Lỗi làm mất nhiều điểm nhất trên toàn site. Lỗi lặp ở nhiều trang thường chỉ cần sửa một chỗ chung.</p>
          <ul className="space-y-1.5 text-sm">
            {top.map((t) => (
              <li key={t.label} className="flex items-start gap-2">
                {icon[t.status]}
                <span className="flex-1">{t.label}</span>
                <span className="shrink-0 tabular-nums text-gray-500">{t.pages} trang</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl bg-white ring-1 ring-black/5">
        {pages.map((p) => {
          const issues = p.checks.filter((c) => c.status !== "good").sort((a, b) => order[a.status] - order[b.status] || cost(b) - cost(a));
          const passed = p.checks.length - issues.length;
          const postId = p.postId;
          const groups = (Object.keys(GROUP_LABEL) as CheckGroup[])
            .map((g) => ({ g, checks: issues.filter((c) => c.group === g) }))
            .filter((x) => x.checks.length);
          return (
            <li key={p.url}>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-gray-50">
                  <span className={`w-10 shrink-0 rounded-md py-0.5 text-center text-xs font-semibold tabular-nums ${tone(p.score)}`} title="Điểm SEO">
                    {p.score}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.path}</span>
                    <span className="block truncate text-xs text-gray-500">{p.title || "(không có tiêu đề)"}</span>
                    {p.keyword !== undefined && <span className="block truncate text-xs text-gray-500">
                      {p.pageKind && <span className="text-gray-700">{PAGE_KIND_LABEL[p.pageKind]} · </span>}
                      {p.keyword === null ? "Không nhắm từ khóa" : p.keyword ? <>Từ khóa: <span className="text-gray-700">{p.keyword}</span></> : <span className="text-red-700">Chưa có từ khóa</span>}
                    </span>}
                  </span>
                  <span className="shrink-0 text-xs text-gray-500">
                    {issues.length ? `${issues.length} điểm cần sửa` : "Đạt hết"}
                  </span>
                </summary>
                <div className="space-y-4 border-t border-gray-100 bg-gray-50/60 px-4 py-4 text-sm">
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-forest-700 hover:underline">
                      Mở trang <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                    {postId && (
                      <Link href={`/admin/posts/${postId}`} className="text-forest-700 hover:underline">
                        Sửa bài viết
                      </Link>
                    )}
                    {postId ? (
                      <span className="text-gray-500">Điểm giống hệt khung SEO trong trình soạn thảo bài.</span>
                    ) : p.pageKind ? (
                      <>
                        <Link href={`/admin/seo/trang?path=${encodeURIComponent(p.path)}`} className="text-forest-700 hover:underline">
                          Sửa SEO trang
                        </Link>
                        <span className="text-gray-500">Tiêu đề, mô tả, từ khóa sửa được ở đây; phần nội dung trang nằm trong code.</span>
                      </>
                    ) : null}
                  </div>
                  {groups.map(({ g, checks }) => (
                    <div key={g}>
                      <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">{GROUP_LABEL[g]}</h3>
                      <ul className="space-y-1.5">
                        {checks.map((c) => (
                          <li key={c.id} className="flex items-start gap-2">
                            {icon[c.status]}
                            <span>
                              <span className="text-gray-900">{c.label}</span>
                              {c.weight === 0 && c.group !== "tech" && <span className="text-gray-500"> · không tính điểm</span>}
                              {c.detail && <span className="block text-gray-600">{c.detail}</span>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {passed > 0 && <p className="text-gray-500">{passed} mục khác đã đạt.</p>}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
