import "server-only";
import { unstable_cache } from "next/cache";
import { postPath, siteUrl } from "@/lib/i18n/routes";
import { analyzeDoc, isArticlePath, pageSibling, parseKeywords, postSibling, scorePosts, type Check, type ScorablePost, type SeoSibling } from "@/features/admin/seo/analyze";
import { decodeEntities, readPage } from "@/features/admin/seo/html";
import { DEFAULT_PAGE_SETTINGS, pageData, pageDocFrom, pageKeywords, templateChecks, type PageData, type PageSettings } from "@/features/admin/seo/page-audit";
import type { PageSeoRow } from "@/lib/seo/page-seo";
import type { PageKind } from "@/db/schema";

/**
 * /admin/seo in two steps. `getSiteCrawl` fetches every URL in the live
 * sitemap and keeps what scoring needs (cached for hours: it is the slow
 * part). `scoreSite` then scores each page on every request with the one
 * checklist in analyze.ts: posts from the database exactly as the editor
 * does, other pages from their HTML, all against each other, so keyword
 * clashes between a post and a service page show up.
 */

export const SITE_AUDIT_TAG = "seo-audit";

export type CrawledPage = {
  url: string;
  path: string;
  lang: "vi" | "en";
  kind: "news" | "page";
  /** HTTP status; 0 when the request failed. */
  status: number;
  ms: number;
  title: string;
  template: Check[];
  /** Non-news pages that loaded: what the checklist reads. */
  data?: PageData;
};

export type SiteCrawl = { ranAt: string; pages: CrawledPage[]; error?: string };

export type AuditedPage = Omit<CrawledPage, "data" | "template"> & {
  score: number;
  checks: Check[];
  postId?: number;
  /** Main focus keyword; null = the page targets none; undefined = unknown. */
  keyword?: string | null;
  /** Coded pages: what the page is for (page_seo.kind). */
  pageKind?: PageKind;
};

const CONCURRENCY = 6;
const TIMEOUT_MS = 20_000;
const HEADERS = { "User-Agent": "DVDL-SEO-Audit/1.0 (+/admin/seo)", "Accept-Language": "vi,en" };

async function sitemapUrls(): Promise<string[]> {
  const res = await fetch(`${siteUrl}/sitemap.xml`, { headers: HEADERS, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`sitemap.xml trả về ${res.status}`);
  const xml = await res.text();
  return [...new Set([...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => decodeEntities(m[1])))];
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

const pathOf = (url: string) => url.replace(/^https?:\/\/[^/]+/, "").replace(/\/+$/, "") || "/";

async function crawl(): Promise<SiteCrawl> {
  const ranAt = new Date().toISOString();
  let urls: string[];
  try {
    urls = await sitemapUrls();
  } catch (e) {
    return { ranAt, pages: [], error: e instanceof Error ? e.message : "Không đọc được sitemap" };
  }
  const sitemap = new Set(urls.flatMap((u) => [u, u.replace(/\/+$/, "")]));

  const pages = await mapLimit(urls, CONCURRENCY, async (url): Promise<CrawledPage> => {
    const path = pathOf(url);
    const base = {
      url,
      path,
      lang: path === "/en" || path.startsWith("/en/") ? ("en" as const) : ("vi" as const),
      kind: isArticlePath(path) ? ("news" as const) : ("page" as const),
    };
    const t0 = Date.now();
    try {
      const res = await fetch(url, { headers: HEADERS, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (res.status !== 200) return { ...base, status: res.status, ms: Date.now() - t0, title: "", template: [] };
      const page = readPage(await res.text());
      const template = templateChecks(page, url, sitemap);
      const data = base.kind === "page" ? pageData(page, { path, template }) : undefined;
      return { ...base, status: 200, ms: Date.now() - t0, title: page.title, template, data };
    } catch {
      return { ...base, status: 0, ms: Date.now() - t0, title: "", template: [] };
    }
  });
  return { ranAt, pages };
}

export const getSiteCrawl = unstable_cache(crawl, ["seo-audit", "v2"], { tags: [SITE_AUDIT_TAG], revalidate: 6 * 3600 });

/** Every crawled page scored now, against the current posts and page settings. */
export function scoreSite(
  crawl: SiteCrawl,
  posts: (ScorablePost & { status: "draft" | "published" })[],
  knownPaths: string[],
  pageRows: PageSeoRow[],
): AuditedPage[] {
  const settings = new Map(pageRows.map((r) => [r.path, r]));
  const settingsFor = (path: string): PageSettings => settings.get(path) ?? DEFAULT_PAGE_SETTINGS;
  const postReports = scorePosts(
    posts,
    knownPaths,
    pageRows.filter((r) => r.kind !== "legal" && r.focusKeyword.trim()).map(pageSibling),
  );
  const postByPath = new Map(posts.filter((p) => p.status === "published").map((p) => [postPath(p.locale ?? "vi", p.slug), p]));
  const pageSiblings: SeoSibling[] = crawl.pages.flatMap((p) => {
    if (!p.data) return [];
    const s = settingsFor(p.path);
    const doc = pageDocFrom(p.data, s, []);
    return [{ path: p.path, label: `trang ${p.path}`, title: doc.title, description: doc.description, keyword: parseKeywords(pageKeywords(s) ?? "")[0] ?? "", live: true }];
  });
  const postSiblings = posts.map(postSibling);

  return crawl.pages.map(({ data, template, ...p }): AuditedPage => {
    if (p.status !== 200) {
      const label = p.status === 0 ? "Không tải được trang" : `Trang trả về mã ${p.status}`;
      const detail = p.status >= 300 && p.status < 400 ? "Sitemap chỉ nên chứa địa chỉ cuối cùng, không phải địa chỉ chuyển hướng." : "Google sẽ gỡ trang khỏi kết quả nếu lỗi kéo dài.";
      return { ...p, score: 0, checks: [{ id: "status", group: "tech", label, status: "bad", detail, weight: 1 }] };
    }
    const post = postByPath.get(p.path);
    if (post) {
      // The editor's report, plus the template checks only the live page can show.
      const report = postReports.get(post.id)!;
      return { ...p, postId: post.id, keyword: report.keywords[0] ?? "", score: report.score, checks: [...report.checks, ...template] };
    }
    if (!data) {
      // A news URL with no published post behind it: hidden, deleted or renamed
      // since the sitemap was built (it rebuilds hourly).
      const missing: Check = {
        id: "post-missing",
        group: "tech",
        label: "Không tìm thấy bài đã đăng ở đường dẫn này",
        status: "bad",
        detail: "Bài có trong sitemap nhưng trong hệ thống không có bài đã đăng nào ở đường dẫn này: có thể vừa bị ẩn, xóa hoặc đổi đường dẫn. Sitemap tự cập nhật trong vòng 1 giờ.",
        weight: 1,
      };
      return { ...p, score: 0, checks: [missing, ...template] };
    }
    const s = settingsFor(p.path);
    const report = analyzeDoc(pageDocFrom(data, s, [...pageSiblings.filter((x) => x.path !== p.path), ...postSiblings], knownPaths));
    const keywords = pageKeywords(s);
    return { ...p, pageKind: s.kind, keyword: keywords === null ? null : (report.keywords[0] ?? ""), score: report.score, checks: report.checks };
  });
}

/** The siblings a coded page is checked against, for its live SEO editor. */
export function pageEditorContext(crawl: SiteCrawl, path: string, posts: (ScorablePost & { status: "draft" | "published" })[], pageRows: PageSeoRow[]) {
  const settings = new Map(pageRows.map((r) => [r.path, r]));
  const siblings: SeoSibling[] = [
    ...crawl.pages.flatMap((p) => {
      if (!p.data || p.path === path) return [];
      const s = settings.get(p.path) ?? DEFAULT_PAGE_SETTINGS;
      const doc = pageDocFrom(p.data, s, []);
      return [{ path: p.path, label: `trang ${p.path}`, title: doc.title, description: doc.description, keyword: parseKeywords(pageKeywords(s) ?? "")[0] ?? "", live: true }];
    }),
    ...posts.map(postSibling),
  ];
  return { data: crawl.pages.find((p) => p.path === path)?.data ?? null, siblings };
}
