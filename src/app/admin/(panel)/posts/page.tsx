import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { dateTime } from "@/features/admin/format";

export const metadata: Metadata = { title: "Bài viết" };

export default async function PostsPage() {
  await requireUser();
  const db = await getDb();
  const { posts } = schema;
  const rows = await db
    .select({ id: posts.id, title: posts.title, slug: posts.slug, status: posts.status, publishedAt: posts.publishedAt, updatedAt: posts.updatedAt, coverUrl: posts.coverUrl })
    .from(posts)
    .orderBy(desc(posts.updatedAt));
  const now = Date.now();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Bài viết</h1>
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
                  </div>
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
