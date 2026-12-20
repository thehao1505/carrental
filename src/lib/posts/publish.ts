import "server-only";
import { and, eq } from "drizzle-orm";
import { after } from "next/server";
import { getDb, schema } from "@/db";
import type { Locale } from "@/lib/i18n/config";
import { postUrl } from "@/lib/i18n/routes";

/**
 * Side effects of saving a post, shared by the /admin editor and the MCP
 * endpoint so both behave the same.
 */

/**
 * Keeps old URLs working across a slug change: a slug that used to redirect is
 * freed for reuse, and a published post's previous slug 308s to the new one
 * (src/proxy.ts). Call after the post row has the new slug. Slugs and their
 * redirects are per locale.
 */
export async function recordSlugChange(
  postId: number,
  locale: Locale,
  previous: { slug: string; status: string } | null,
  nextSlug: string,
) {
  const db = await getDb();
  const { postRedirects } = schema;
  await db.delete(postRedirects).where(and(eq(postRedirects.locale, locale), eq(postRedirects.fromSlug, nextSlug)));
  if (previous && previous.slug !== nextSlug && previous.status === "published") {
    await db
      .insert(postRedirects)
      .values({ locale, fromSlug: previous.slug, postId })
      .onConflictDoUpdate({ target: [postRedirects.locale, postRedirects.fromSlug], set: { postId } });
  }
}

/**
 * Tell Bing (and so Copilot), Yandex and other IndexNow engines about a new or
 * changed article right after the response. Production only; failures are
 * ignored, the sitemap still covers it. Key file: public/a6166697b4656c68b9262b33878b5b64.txt
 */
export function pingIndexNow(locale: Locale, slug: string) {
  if (process.env.VERCEL_ENV !== "production") return;
  after(async () => {
    const host = "www.dvdldaiduong.com";
    const key = "a6166697b4656c68b9262b33878b5b64";
    await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList: [postUrl(locale, slug)] }),
    }).catch(() => {});
  });
}
