"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { pageKinds, type PageKind } from "@/db/schema";
import { requireUser } from "@/lib/admin/auth";
import { SITE_AUDIT_TAG } from "@/lib/admin/site-audit";
import { PAGE_SEO_TAG } from "@/lib/seo/page-seo";

/** Drops the cached audit; the page reloads and scores every URL again. */
export async function rerunAudit() {
  await requireUser();
  updateTag(SITE_AUDIT_TAG);
}

const text = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/**
 * Saves a coded page's SEO settings. Revalidating PAGE_SEO_TAG rebuilds every
 * page that read them, so a new title or description is live on the next visit.
 */
export async function savePageSeo(form: FormData) {
  await requireUser();
  const path = text(form, "path", 200);
  if (!path.startsWith("/")) throw new Error("Đường dẫn không hợp lệ");
  const kindValue = text(form, "kind", 20);
  const kind: PageKind = (pageKinds as readonly string[]).includes(kindValue) ? (kindValue as PageKind) : "service";
  const values = {
    kind,
    focusKeyword: text(form, "focusKeyword", 200),
    seoTitle: text(form, "seoTitle", 120),
    metaDescription: text(form, "metaDescription", 300),
    updatedAt: new Date(),
  };
  const db = await getDb();
  await db
    .insert(schema.pageSeo)
    .values({ path, ...values })
    .onConflictDoUpdate({ target: schema.pageSeo.path, set: values });
  updateTag(PAGE_SEO_TAG);
  redirect(`/admin/seo/trang?path=${encodeURIComponent(path)}&saved=1`);
}
