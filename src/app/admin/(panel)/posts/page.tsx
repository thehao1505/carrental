import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { dateTime } from "@/features/admin/format";
import { analyzeSeo, parseKeywords } from "@/features/admin/seo/analyze";
import { getLinkTargets } from "@/lib/posts/link-targets";

export const metadata: Metadata = { title: "Bài viết" };

export default async function PostsPage() {
  await requireUser();
  const db = await getDb();
  const { posts } = schema;
  const [rows, linkTargets] = await Promise.all([db.select().from(posts).orderBy(desc(posts.updatedAt)), getLinkTargets()]);
  const now = Date.now();
  const knownPaths = linkTargets.map((t) => t.href);
  // The same checklist as the editor, so the list shows which posts need work.
  const seo = new Map(
    rows.map((p) => {
      const report = analyzeSeo({
        ...p,
        coverUrl: p.coverUrl ?? "",
        publishedSlug: p.status === "published" ? p.slug : undefined,
        siblings: rows.filter((o) => o.id !== p.id),
        knownPaths,
      });
      const worst = report.checks.filter((c) => c.status === "bad" && c.weight > 0).sort((a, b) => b.weight - a.weight)[0];
      return [p.id, { score: report.score, keyword: parseKeywords(p.focusKeyword)[0] ?? "", worst: worst?.label }];
    }),
  );
  const published = rows.filter((p) => p.status === "published" && !p.noindex);
  const avg = published.length ? Math.round(published.reduce((s, p) => s + seo.get(p.id)!.score, 0) / published.length) : null;
  const tone = (n: number) => (n >= 80 ? "bg-emerald-50 text-emerald-800" : n >= 50 ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-800");

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Bài viết</h1>
          {avg !== null && <p className="text-sm text-gray-500">Điểm SEO trung bình các bài đang lên Google: {avg}/100</p>}
        </div>
        <Link href="/admin/posts/new" className="rounded-lg bg-forest-500 px-4 py-2 text-sm font-semibold text-white">
          + Viết bài mới
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-black/5">Chưa có bài viết nào.</p>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl bg-white ring-1 ring-black/5">
          {rows.map((p) => {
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
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
