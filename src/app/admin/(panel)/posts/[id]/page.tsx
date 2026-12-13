import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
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
  const [post] = await db.select().from(schema.posts).where(eq(schema.posts.id, id)).limit(1);
  if (!post) notFound();
  const { created } = await searchParams;
  const [linkTargets, siblings, otherPages] = await Promise.all([getLinkTargets(post.id), getSeoSiblings(post.id), getPageSiblings()]);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/admin/posts" className="text-sm text-gray-500 hover:text-gray-900">
          ← Bài viết
        </Link>
        <form action={deletePost}>
          <input type="hidden" name="id" value={post.id} />
          <ConfirmButton message="Xóa bài viết này? Link bài trên web sẽ thành 404." className="text-sm text-red-700 hover:underline">
            Xóa bài
          </ConfirmButton>
        </form>
      </div>
      {created && <p className="rounded-lg bg-forest-50 px-4 py-2 text-sm text-forest-700">Đã tạo bài viết.</p>}
      <PostEditor post={post} linkTargets={linkTargets} siblings={siblings} otherPages={otherPages} />
    </div>
  );
}
