import { countWords, type BodyFacts } from "@/features/tin-tuc/post-text";
import type { PageKind } from "@/db/schema";
import type { Check, CheckStatus, SeoDoc, SeoSibling } from "./analyze";
import type { PageFacts } from "./html";

/**
 * Turns a rendered page into an `SeoDoc`, so service pages, legal pages and
 * the English site are scored by the same checklist as news posts
 * (analyze.ts). Plus the checks only rendered HTML can answer (canonical,
 * hreflang, sharing tags, structured data): shown, never scored.
 */

/** The file behind a next/image URL, so one picture at two sizes counts once. */
const fileOf = (src: string) => {
  const m = src.match(/[?&]url=([^&]+)/);
  return m ? decodeURIComponent(m[1]) : src;
};

/** The page's content read like a post body: what `bodyFacts` gives for a post. */
export function contentFacts(page: PageFacts): BodyFacts {
  const headings = page.blocks.flatMap((b) => (b.kind === "h" && b.level >= 2 ? [{ level: b.level, text: b.text, id: "" }] : []));
  const paragraphs = page.blocks.flatMap((b) => (b.kind === "p" ? [b.text] : []));
  const sectionWords = [0];
  for (const b of page.blocks) {
    if (b.kind === "h" && b.level >= 2) sectionWords.push(0);
    else if (b.kind === "p") sectionWords[sectionWords.length - 1] += countWords(b.text);
  }
  // alt="" marks a decorative image on purpose (screen readers skip it); only
  // a missing alt attribute is a fault. Each picture counts once.
  const seen = new Set<string>();
  const images: BodyFacts["images"] = [];
  for (const i of page.images) {
    const src = fileOf(i.src);
    if (!i.inMain || !src || i.alt === "" || seen.has(src)) continue;
    seen.add(src);
    images.push({ src, alt: i.alt ?? "" });
  }
  return {
    text: page.mainText,
    firstParagraph: paragraphs[0] ?? "",
    paragraphs,
    sectionWords,
    words: countWords(page.mainText),
    headings,
    links: page.anchors.filter((a) => a.inMain && a.href && !a.href.startsWith("#")).map((a) => ({ href: a.href, text: a.text })),
    images,
  };
}

/** Everything the checklist needs from the page itself; its settings and the other pages come at scoring time. */
export type PageData = Omit<SeoDoc, "kind" | "keywords" | "siblings" | "knownPaths">;

/** A page's row in page_seo, or the defaults when it has none. */
export type PageSettings = { kind: PageKind; focusKeyword: string; seoTitle: string; metaDescription: string };
export const DEFAULT_PAGE_SETTINGS: PageSettings = { kind: "service", focusKeyword: "", seoTitle: "", metaDescription: "" };

/** Legal pages target no phrase; a utility page only if one is set. */
export const pageKeywords = (s: PageSettings): string | null =>
  s.kind === "legal" || (s.kind === "utility" && !s.focusKeyword.trim()) ? null : s.focusKeyword;

/**
 * The page as the checklist sees it with these settings: a title or
 * description set in /admin replaces what the page rendered. Used by
 * /admin/seo and live in the page's SEO editor, so both agree.
 */
export function pageDocFrom(data: PageData, s: PageSettings, siblings: SeoSibling[], knownPaths?: string[]): SeoDoc {
  return {
    ...data,
    kind: s.kind,
    title: s.seoTitle.trim() || data.title,
    description: s.metaDescription.trim() || data.description,
    keywords: pageKeywords(s),
    siblings,
    knownPaths,
  };
}

export function pageData(page: PageFacts, opts: { path: string; template: Check[] }): PageData {
  const h1s = page.headings.filter((h) => h.level === 1);
  return {
    path: opts.path,
    title: page.title,
    h1: h1s[0]?.text ?? "",
    h1Count: h1s.length,
    description: page.meta.description ?? "",
    facts: contentFacts(page),
    cover: { url: page.meta["og:image"] ?? "", alt: null },
    noindex: /noindex/i.test(page.meta.robots ?? ""),
    pathLocked: true,
    template: opts.template,
  };
}

const sameUrl = (a: string, b: string) => a.replace(/\/+$/, "") === b.replace(/\/+$/, "");

/** What only the rendered page shows. Never scored: these live in shared templates. */
export function templateChecks(page: PageFacts, url: string, sitemap: ReadonlySet<string>): Check[] {
  const checks: Check[] = [];
  const add = (id: string, label: string, status: CheckStatus, detail?: string) => checks.push({ id, group: "tech", label, status, detail, weight: 0 });

  const canonical = page.canonical;
  add(
    "canonical",
    !canonical ? "Thiếu canonical" : sameUrl(canonical, url) ? "Canonical trỏ đúng trang" : "Canonical trỏ sang trang khác",
    !canonical ? "warn" : sameUrl(canonical, url) ? "good" : "bad",
    !canonical ? "Canonical cho Google biết đâu là địa chỉ chính của trang." : !sameUrl(canonical, url) ? `Trỏ tới ${canonical}: Google sẽ bỏ trang này và chỉ giữ trang kia.` : undefined,
  );
  const alternates = Object.entries(page.alternates);
  if (alternates.length) {
    const self = alternates.some(([, href]) => sameUrl(href, url));
    const dead = alternates.filter(([, href]) => !sitemap.has(href.replace(/\/+$/, "")) && !sitemap.has(href));
    const status: CheckStatus = !self || dead.length ? "bad" : page.alternates["x-default"] ? "good" : "warn";
    add(
      "hreflang",
      status === "good" ? "Liên kết bản tiếng Việt / tiếng Anh đúng" : "Liên kết ngôn ngữ (hreflang) chưa đúng",
      status,
      !self ? "Danh sách hreflang không có chính trang này." : dead.length ? `Trỏ tới trang không có trong sitemap: ${dead.map(([, h]) => h).join(", ")}.` : !page.alternates["x-default"] ? "Thiếu x-default." : undefined,
    );
  }
  const og = ["og:title", "og:description"].filter((k) => !page.meta[k]);
  add("og", og.length ? `Thiếu ${og.join(", ")}` : "Đủ tiêu đề, mô tả khi chia sẻ", og.length ? "warn" : "good", og.length ? "Facebook, Zalo dùng các thẻ này cho khung xem trước khi chia sẻ link." : undefined);
  const invalid = page.jsonLd.filter((j) => {
    try {
      JSON.parse(j);
      return false;
    } catch {
      return true;
    }
  });
  add(
    "schema",
    !page.jsonLd.length ? "Chưa có dữ liệu có cấu trúc" : invalid.length ? `${invalid.length} khối dữ liệu có cấu trúc bị lỗi` : `${page.jsonLd.length} khối dữ liệu có cấu trúc`,
    !page.jsonLd.length ? "warn" : invalid.length ? "bad" : "good",
    !page.jsonLd.length ? "Dữ liệu có cấu trúc (JSON-LD) giúp Google hiện thêm thông tin như giá, đường dẫn trang." : invalid.length ? "JSON không đọc được, Google sẽ bỏ qua." : undefined,
  );
  if (!page.lang) add("lang", "Thiếu khai báo ngôn ngữ", "warn", "Thẻ <html> cần lang=\"vi\" hoặc lang=\"en\".");
  return checks;
}
