import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { PostEditor } from "@/features/admin/post-editor";
import { getLinkTargets, getPageSiblings, getSeoSiblings } from "@/lib/posts/link-targets";

export const metadata: Metadata = { title: "Viết bài mới" };

type Props = { searchParams: Promise<{ translationOf?: string }> };

/** A new Vietnamese post, or with ?translationOf=<id> the English version of that post. */
export default async function NewPostPage({ searchParams }: Props) {
  await requireUser();
  const originalId = Number((await searchParams).translationOf ?? 0);
  let original: { id: number; title: string; coverUrl: string | null } | null = null;
  if (originalId) {
    const db = await getDb();
    const { posts } = schema;
    const [row] = await db
      .select({ id: posts.id, title: posts.title, coverUrl: posts.coverUrl })
      .from(posts)
      .where(and(eq(posts.id, originalId), eq(posts.locale, "vi")))
      .limit(1);
    if (!row) notFound();
    const [existing] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.translationOf, row.id), eq(posts.locale, "en")))
      .limit(1);
    if (existing) redirect(`/admin/posts/${existing.id}`);
    original = row;
  }
  const locale = original ? "en" : "vi";
  const [linkTargets, siblings, otherPages] = await Promise.all([getLinkTargets({ locale }), getSeoSiblings(locale), getPageSiblings()]);
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <Link href={original ? `/admin/posts/${original.id}` : "/admin/posts"} className="text-sm text-gray-500 hover:text-gray-900">
        ← {original ? original.title : "Bài viết"}
      </Link>
      {original && (
        <p className="rounded-lg bg-sky-50 px-4 py-2 text-sm text-sky-900">
          Bản tiếng Anh của bài “{original.title}”. Sẽ hiện ở /en/news khi đăng.
        </p>
      )}
      <PostEditor translationOf={original ?? undefined} linkTargets={linkTargets} siblings={siblings} otherPages={otherPages} />
    </div>
  );
}
