import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { Post } from "@/db/schema";
import { requireUser } from "@/lib/admin/auth";
import { dateTime } from "@/features/admin/format";
import { parseKeywords, scorePosts } from "@/features/admin/seo/analyze";
import { getLinkTargets, getPageSiblings } from "@/lib/posts/link-targets";

export const metadata: Metadata = { title: "Bài viết" };

export default async function PostsPage() {
  await requireUser();
  const db = await getDb();
  const { posts } = schema;
  const [rows, linkTargets, otherPages] = await Promise.all([db.select().from(posts).orderBy(desc(posts.updatedAt)), getLinkTargets(), getPageSiblings()]);
  const now = Date.now();
  const knownPaths = linkTargets.map((t) => t.href);
  // The same checklist as the editor, so the list shows which posts need work.
  const reports = scorePosts(rows, knownPaths, otherPages);
  const seo = new Map(
    rows.map((p) => {
      const report = reports.get(p.id)!;
      const worst = report.checks.filter((c) => c.status === "bad" && c.weight > 0).sort((a, b) => b.weight - a.weight)[0];
      return [p.id, { score: report.score, keyword: parseKeywords(p.focusKeyword)[0] ?? "", worst: worst?.label }];
    }),
  );
  const published = rows.filter((p) => p.status === "published" && !p.noindex);
  const avg = published.length ? Math.round(published.reduce((s, p) => s + seo.get(p.id)!.score, 0) / published.length) : null;
  // Originals are listed; each shows its English version (or that it has none) underneath.
  const originals = rows.filter((p) => p.locale === "vi");
  const translationOf = new Map(rows.filter((p) => p.translationOf !== null).map((p) => [p.translationOf!, p]));
  const translated = originals.filter((p) => translationOf.get(p.id)?.status === "published").length;
  const tone = (n: number) => (n >= 80 ? "bg-emerald-50 text-emerald-800" : n >= 50 ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-800");

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Bài viết</h1>
          {avg !== null && <p className="text-sm text-gray-500">Điểm SEO trung bình các bài đang lên Google: {avg}/100</p>}
          {originals.length > 0 && (
            <p className="text-sm text-gray-500">
              Đã đăng bản tiếng Anh: {translated}/{originals.length} bài
            </p>
          )}
        </div>
        <Link href="/admin/posts/new" className="rounded-lg bg-forest-500 px-4 py-2 text-sm font-semibold text-white">
          + Viết bài mới
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-black/5">Chưa có bài viết nào.</p>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl bg-white ring-1 ring-black/5">
          {originals.map((p) => {
            const scheduled = p.status === "published" && p.publishedAt && p.publishedAt.getTime() > now;
            const info = seo.get(p.id)!;
            return (
              <li key={p.id}>
                <Link href={`/admin/posts/${p.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-gray-50">
                  {p.coverUrl ? (
                    <Image src={p.coverUrl} alt="" width={96} height={64} className="h-12 w-[72px] shrink-0 rounded-md object-cover" />
                  ) : (
                    <div className="h-12 w-[72px] shrink-0 rounded-md bg-gray-100" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p.title}</p>
                    <p className="truncate text-xs text-gray-500">/tin-tuc/{p.slug} · sửa {dateTime(p.updatedAt)}</p>
                    <p className="truncate text-xs text-gray-500">
                      {info.keyword ? <>Từ khóa: <span className="text-gray-700">{info.keyword}</span></> : <span className="text-red-700">Chưa có từ khóa</span>}
                      {info.worst && info.keyword ? <span className="text-red-700"> · {info.worst}</span> : null}
                      {p.noindex ? <span className="text-gray-700"> · ẩn khỏi Google</span> : null}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${tone(info.score)}`} title="Điểm SEO">
                    {info.score}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      p.status === "draft" ? "bg-gray-100 text-gray-700" : scheduled ? "bg-sky-100 text-sky-900" : "bg-forest-50 text-forest-700"
                    }`}
                  >
                    {p.status === "draft" ? "Nháp" : scheduled ? "Hẹn giờ" : "Đã đăng"}
                  </span>
                </Link>
                <TranslationRow original={p} translation={translationOf.get(p.id)} score={(id) => seo.get(id)!.score} tone={tone} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function TranslationRow({
  original,
  translation,
  score,
  tone,
}: {
  original: Post;
  translation: Post | undefined;
  score: (id: number) => number;
  tone: (n: number) => string;
}) {
  if (!translation)
    return (
      <Link href={`/admin/posts/new?translationOf=${original.id}`} className="flex items-center gap-2 py-1.5 pl-[104px] pr-4 text-xs text-gray-500 hover:bg-gray-50">
        <span className="rounded bg-gray-100 px-1.5 py-0.5 font-semibold text-gray-600">EN</span>
        Chưa có bản tiếng Anh · <span className="text-forest-600">+ Tạo</span>
      </Link>
    );
  const scheduled = translation.status === "published" && translation.publishedAt && translation.publishedAt.getTime() > Date.now();
  return (
    <Link href={`/admin/posts/${translation.id}`} className="flex items-center gap-2 py-1.5 pl-[104px] pr-4 text-xs hover:bg-gray-50">
      <span className="rounded bg-sky-100 px-1.5 py-0.5 font-semibold text-sky-900">EN</span>
      <span className="min-w-0 flex-1 truncate text-gray-700" lang="en">
        {translation.title} <span className="text-gray-500">· /en/news/{translation.slug}</span>
      </span>
      <span className={`shrink-0 rounded-md px-2 py-0.5 font-semibold tabular-nums ${tone(score(translation.id))}`} title="Điểm SEO">
        {score(translation.id)}
      </span>
      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 font-medium ${
          translation.status === "draft" ? "bg-gray-100 text-gray-700" : scheduled ? "bg-sky-100 text-sky-900" : "bg-forest-50 text-forest-700"
        }`}
      >
        {translation.status === "draft" ? "Nháp" : scheduled ? "Hẹn giờ" : "Đã đăng"}
      </span>
    </Link>
  );
}
