import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { PostEditor } from "@/features/admin/post-editor";
import { getLinkTargets, getPageSiblings, getSeoSiblings } from "@/lib/posts/link-targets";
import { ConfirmButton } from "@/features/admin/confirm-button";
import { deletePost } from "../actions";

export const metadata: Metadata = { title: "Sửa bài viết" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> };

export default async function EditPostPage({ params, searchParams }: Props) {
  await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const { posts } = schema;
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!post) notFound();
  const { created } = await searchParams;
  const isTranslation = post.translationOf !== null;
  const [[counterpart], linkTargets, siblings, otherPages] = await Promise.all([
    // The other language: the original of a translation, or the English version of an original.
    isTranslation
      ? db.select({ id: posts.id, title: posts.title, status: posts.status }).from(posts).where(eq(posts.id, post.translationOf!)).limit(1)
      : db
          .select({ id: posts.id, title: posts.title, status: posts.status })
          .from(posts)
          .where(and(eq(posts.translationOf, post.id), eq(posts.locale, "en")))
          .limit(1),
    getLinkTargets({ locale: post.locale, excludePostId: post.id }),
    getSeoSiblings(post.locale, post.id),
    getPageSiblings(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/admin/posts" className="text-sm text-gray-500 hover:text-gray-900">
          ← Bài viết
        </Link>
        <form action={deletePost}>
          <input type="hidden" name="id" value={post.id} />
          <ConfirmButton
            message={
              isTranslation
                ? "Xóa bản tiếng Anh này? Link bài tiếng Anh trên web sẽ thành 404; bài tiếng Việt vẫn giữ nguyên."
                : counterpart
                  ? "Xóa bài viết này? Bản tiếng Anh của bài cũng bị xóa theo, và link cả hai bài trên web sẽ thành 404."
                  : "Xóa bài viết này? Link bài trên web sẽ thành 404."
            }
            className="text-sm text-red-700 hover:underline"
          >
            {isTranslation ? "Xóa bản tiếng Anh" : "Xóa bài"}
          </ConfirmButton>
        </form>
      </div>
      {created && <p className="rounded-lg bg-forest-50 px-4 py-2 text-sm text-forest-700">Đã tạo bài viết.</p>}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isTranslation ? "bg-sky-100 text-sky-900" : "bg-gray-100 text-gray-700"}`}>
          {isTranslation ? "EN · Tiếng Anh" : "VI · Tiếng Việt"}
        </span>
        {isTranslation ? (
          counterpart && (
            <Link href={`/admin/posts/${counterpart.id}`} className="text-forest-600 hover:underline">
              Bản dịch của: {counterpart.title} →
            </Link>
          )
        ) : counterpart ? (
          <Link href={`/admin/posts/${counterpart.id}`} className="text-forest-600 hover:underline">
            Bản tiếng Anh{counterpart.status === "draft" ? " (nháp)" : ""}: {counterpart.title} →
          </Link>
        ) : (
          <Link href={`/admin/posts/new?translationOf=${post.id}`} className="text-forest-600 hover:underline">
            + Tạo bản tiếng Anh
          </Link>
        )}
      </div>
      <PostEditor key={post.id} post={post} linkTargets={linkTargets} siblings={siblings} otherPages={otherPages} />
    </div>
  );
}
