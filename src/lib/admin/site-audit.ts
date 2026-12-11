import "server-only";
import { unstable_cache } from "next/cache";
import { siteUrl } from "@/lib/i18n/routes";
import { norm } from "@/features/admin/seo/analyze";
import { decodeEntities, readPage, type PageFacts } from "@/features/admin/seo/html";
import { auditPage, type PageCheck } from "@/features/admin/seo/page-audit";

/**
 * Scores every URL in the live sitemap from the HTML visitors and Google get,
 * so the result reflects what is deployed, not this checkout. Cached for a
 * few hours under SITE_AUDIT_TAG; /admin/seo has a button to run it again.
 */

export const SITE_AUDIT_TAG = "seo-audit";

export type AuditedPage = {
  url: string;
  path: string;
  lang: "vi" | "en";
  kind: "news" | "page";
  /** HTTP status; 0 when the request failed. */
  status: number;
  ms: number;
  title: string;
  score: number;
  checks: PageCheck[];
};

export type SiteAudit = { ranAt: string; pages: AuditedPage[]; error?: string };

const CONCURRENCY = 6;
const TIMEOUT_MS = 20_000;
const HEADERS = { "User-Agent": "DVDL-SEO-Audit/1.0 (+/admin/seo)", "Accept-Language": "vi,en" };

async function sitemapUrls(): Promise<string[]> {
  const res = await fetch(`${siteUrl}/sitemap.xml`, { headers: HEADERS, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`sitemap.xml trả về ${res.status}`);
  const xml = await res.text();
  return [...new Set([...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => decodeEntities(m[1])))];
}

type Fetched = { url: string; status: number; ms: number; facts: PageFacts | null };

async function fetchPage(url: string): Promise<Fetched> {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { headers: HEADERS, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS) });
    const facts = res.status === 200 ? readPage(await res.text()) : null;
    return { url, status: res.status, ms: Date.now() - t0, facts };
  } catch {
    return { url, status: 0, ms: Date.now() - t0, facts: null };
  }
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

const pathOf = (url: string) => url.replace(/^https?:\/\/[^/]+/, "") || "/";

export async function runSiteAudit(): Promise<SiteAudit> {
  const ranAt = new Date().toISOString();
  let urls: string[];
  try {
    urls = await sitemapUrls();
  } catch (e) {
    return { ranAt, pages: [], error: e instanceof Error ? e.message : "Không đọc được sitemap" };
  }
  const sitemap = new Set(urls.flatMap((u) => [u, u.replace(/\/+$/, "")]));
  const fetched = await mapLimit(urls, CONCURRENCY, fetchPage);

  const groupBy = (key: (f: PageFacts) => string) => {
    const map = new Map<string, string[]>();
    for (const f of fetched) {
      const k = f.facts ? norm(key(f.facts)) : "";
      if (k) map.set(k, [...(map.get(k) ?? []), f.url]);
    }
    return (f: Fetched) => (map.get(norm(f.facts ? key(f.facts) : "")) ?? []).filter((u) => u !== f.url).map(pathOf);
  };
  const sameTitle = groupBy((f) => f.title);
  const sameDescription = groupBy((f) => f.meta.description ?? "");

  const pages = fetched.map((f): AuditedPage => {
    const path = pathOf(f.url);
    const base = {
      url: f.url,
      path,
      lang: path === "/en" || path.startsWith("/en/") ? ("en" as const) : ("vi" as const),
      kind: path.startsWith("/tin-tuc/") ? ("news" as const) : ("page" as const),
      status: f.status,
      ms: f.ms,
    };
    if (!f.facts) {
      const label = f.status === 0 ? "Không tải được trang" : `Trang trả về mã ${f.status}`;
      const detail = f.status >= 300 && f.status < 400 ? "Sitemap chỉ nên chứa địa chỉ cuối cùng, không phải địa chỉ chuyển hướng." : "Google sẽ gỡ trang khỏi kết quả nếu lỗi kéo dài.";
      return { ...base, title: "", score: 0, checks: [{ id: "status", group: "tech", label, status: "bad", detail, weight: 3 }] };
    }
    const { checks, score } = auditPage(f.facts, { url: f.url, sitemap, sameTitle: sameTitle(f), sameDescription: sameDescription(f) });
    return { ...base, title: f.facts.title, score, checks };
  });

  return { ranAt, pages };
}

export const getSiteAudit = unstable_cache(runSiteAudit, ["seo-audit", "v1"], { tags: [SITE_AUDIT_TAG], revalidate: 6 * 3600 });
