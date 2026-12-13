import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/admin/auth";
import { PostEditor } from "@/features/admin/post-editor";
import { getLinkTargets, getPageSiblings, getSeoSiblings } from "@/lib/posts/link-targets";

export const metadata: Metadata = { title: "Viết bài mới" };

export default async function NewPostPage() {
  await requireUser();
  const [linkTargets, siblings, otherPages] = await Promise.all([getLinkTargets(), getSeoSiblings(), getPageSiblings()]);
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <Link href="/admin/posts" className="text-sm text-gray-500 hover:text-gray-900">
        ← Bài viết
      </Link>
      <PostEditor linkTargets={linkTargets} siblings={siblings} otherPages={otherPages} />
    </div>
  );
}
