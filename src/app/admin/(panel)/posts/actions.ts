"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import type { PostBody } from "@/db/schema";
import { requireUser } from "@/lib/admin/auth";
import { POSTS_TAG } from "@/lib/posts/queries";
import { clearSlugCache } from "@/lib/posts/slugs";
import { pingIndexNow, recordSlugChange } from "@/lib/posts/publish";
import { slugify } from "@/features/admin/slugify";

export type PostState = { error?: string; savedAt?: number };

/** Public pages that list posts outside the cached queries' tag. */
function refreshPublic() {
  updateTag(POSTS_TAG);
  clearSlugCache();
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/llms-full.txt");
}

/** "2026-12-09T08:30" typed in Vietnam time → Date. */
function parseLocal(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+07:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function savePost(_prev: PostState, form: FormData): Promise<PostState> {
  await requireUser();
  const idRaw = form.get("id");
  const id = idRaw ? Number(idRaw) : null;
  const title = String(form.get("title") ?? "").trim().slice(0, 200);
  const slug = slugify(String(form.get("slug") ?? "") || title);
  const excerpt = String(form.get("excerpt") ?? "").trim().slice(0, 400);
  const coverUrl = String(form.get("coverUrl") ?? "").trim() || null;
  const coverAlt = String(form.get("coverAlt") ?? "").trim().slice(0, 200);
  const status = form.get("status") === "published" ? "published" : "draft";
  const publishedAtInput = String(form.get("publishedAt") ?? "");
  const seoTitle = String(form.get("seoTitle") ?? "").trim().slice(0, 120);
  const metaDescription = String(form.get("metaDescription") ?? "").trim().slice(0, 300);
  const focusKeyword = String(form.get("focusKeyword") ?? "").trim().slice(0, 200);
  const noindex = form.get("noindex") === "on";

  if (!title) return { error: "Cần có tiêu đề." };
  if (!slug) return { error: "Đường dẫn (slug) không hợp lệ." };
  if (coverUrl && !/^(https:\/\/|\/uploads\/)/.test(coverUrl)) return { error: "Ảnh bìa không hợp lệ." };

  let body: PostBody;
  try {
    body = JSON.parse(String(form.get("body") ?? ""));
    if (body?.type !== "doc") throw new Error();
  } catch {
    return { error: "Nội dung bài viết bị lỗi, hãy thử lại." };
  }

  const db = await getDb();
  const { posts } = schema;
  const [clash] = await db
    .select({ id: posts.id })
    .from(posts)
    .where(id ? and(eq(posts.slug, slug), ne(posts.id, id)) : eq(posts.slug, slug))
    .limit(1);
  if (clash) return { error: `Đường dẫn "${slug}" đã có bài khác dùng.` };

  let publishedAt = parseLocal(publishedAtInput);
  if (status === "published" && !publishedAt) publishedAt = new Date();

  const values = {
    title, slug, excerpt, coverUrl, coverAlt, body, status, publishedAt,
    seoTitle, metaDescription, focusKeyword, noindex, updatedAt: new Date(),
  } as const;

  if (id) {
    const [before] = await db.select({ slug: posts.slug, status: posts.status }).from(posts).where(eq(posts.id, id)).limit(1);
    await db.update(posts).set(values).where(eq(posts.id, id));
    await recordSlugChange(id, before ?? null, slug);
    refreshPublic();
    if (status === "published" && !noindex) pingIndexNow(slug);
    return { savedAt: Date.now() };
  }

  const [created] = await db.insert(posts).values(values).returning({ id: posts.id });
  await recordSlugChange(created.id, null, slug);
  refreshPublic();
  if (status === "published" && !noindex) pingIndexNow(slug);
  redirect(`/admin/posts/${created.id}?created=1`);
}

export async function deletePost(form: FormData) {
  await requireUser();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  const db = await getDb();
  await db.delete(schema.posts).where(eq(schema.posts.id, id));
  refreshPublic();
  redirect("/admin/posts");
}
