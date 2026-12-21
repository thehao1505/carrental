import { bodyFacts, countWords, isInternalLink, toSlug, type BodyFacts } from "@/features/tin-tuc/post-text";
import type { PageKind } from "@/db/schema";
import type { Locale } from "@/lib/i18n/config";
import { postPath } from "@/lib/i18n/routes";

/**
 * The one SEO checklist for every page on the site: news posts (read from the
 * editor's fields, live as you type) and every other page (read from its
 * rendered HTML on /admin/seo). Both are turned into an `SeoDoc` and scored by
 * `analyzeDoc`, so a page and a post are held to the same rules and their
 * scores compare. The only differences are what the page is for: an article
 * has to be longer than a price or booking page, and only articles are asked
 * for an outside source and a short excerpt.
 *
 * Pure and synchronous so it reruns on every keystroke and imports anywhere.
 * Thresholds follow common on-page practice rather than any one plugin's
 * scoring; Google publishes no formula, so these are guardrails, not a
 * ranking promise.
 */

export type CheckStatus = "good" | "warn" | "bad";
export type CheckGroup = "kw" | "meta" | "content" | "links" | "images" | "tech";
export type CheckFix = { label: string; field: "slug" | "metaDescription"; value: string };
export type Check = {
  id: string;
  group: CheckGroup;
  label: string;
  status: CheckStatus;
  detail?: string;
  /** How much the check counts towards the score. 0 = shown, not scored. */
  weight: number;
  fix?: CheckFix;
};

export const GROUP_LABEL: Record<CheckGroup, string> = {
  kw: "Từ khóa",
  meta: "Tiêu đề & mô tả",
  content: "Nội dung",
  links: "Liên kết",
  images: "Hình ảnh",
  tech: "Kỹ thuật (không tính điểm)",
};

/** How a failing check reads in the site-wide "fix first" list. */
export const ISSUE_LABEL: Record<string, string> = {
  kw: "Chưa có từ khóa chính",
  "kw-unique": "Nhiều trang nhắm cùng một từ khóa",
  "kw-title": "Từ khóa chưa có (hoặc nằm cuối) trong tiêu đề SEO",
  "kw-h1": "Từ khóa chưa có trong tiêu đề trang (H1)",
  "kw-desc": "Từ khóa chưa có trong mô tả",
  "kw-slug": "Từ khóa chưa có trong đường dẫn",
  "kw-intro": "Từ khóa chưa có trong đoạn mở đầu",
  "kw-heading": "Từ khóa chưa có trong tiêu đề phụ",
  "kw-density": "Mật độ từ khóa chưa hợp lý",
  "kw-alt": "Từ khóa chưa có trong alt ảnh",
  "kw-secondary": "Thiếu từ khóa phụ trong nội dung",
  "title-len": "Tiêu đề SEO quá dài hoặc quá ngắn",
  "title-unique": "Tiêu đề trùng trang khác",
  "desc-len": "Mô tả quá dài, quá ngắn hoặc thiếu",
  "desc-unique": "Mô tả trùng trang khác",
  "slug-len": "Đường dẫn dài",
  excerpt: "Thiếu mô tả ngắn",
  noindex: "Trang đang ẩn khỏi Google",
  h1: "Thiếu H1 hoặc có nhiều H1",
  words: "Nội dung mỏng",
  headings: "Ít tiêu đề phụ H2",
  "heading-order": "Tiêu đề nhảy cấp",
  "heading-dup": "Tiêu đề phụ trùng nhau",
  sections: "Đoạn dài không có tiêu đề phụ",
  paragraphs: "Đoạn văn quá dài",
  sentences: "Nhiều câu quá dài",
  "links-in": "Ít link nội bộ",
  "links-dead": "Link tới bài không tồn tại",
  "links-self": "Trang tự link tới chính nó",
  "links-out": "Chưa có link ra nguồn ngoài",
  anchors: "Link có chữ chung chung",
  cover: "Thiếu ảnh khi chia sẻ hoặc ảnh bìa thiếu alt",
  "cover-size": "Ảnh bìa hẹp hơn 1200px",
  alts: "Ảnh thiếu alt",
  "alts-generic": "Ảnh có alt chung chung",
  "alts-unique": "Nhiều ảnh dùng chung một alt",
  status: "Trang lỗi hoặc chuyển hướng",
  "post-missing": "Bài trong sitemap không còn trong hệ thống",
  canonical: "Canonical thiếu hoặc trỏ sai",
  hreflang: "Liên kết ngôn ngữ (hreflang) chưa đúng",
  og: "Thiếu thẻ chia sẻ mạng xã hội",
  schema: "Dữ liệu có cấu trúc thiếu hoặc lỗi",
  lang: "Thiếu khai báo ngôn ngữ",
};

/** Another page or post, for duplicate keyword / title / description checks. */
export type SeoSibling = {
  path: string;
  /** How to name it in a message. */
  label: string;
  /** Empty when unknown: then it only takes part in the keyword check. */
  title: string;
  description: string;
  /** Main focus keyword, or "". */
  keyword: string;
  /** Published; a clash with a draft is only a warning. */
  live: boolean;
};

/** One page, whatever it is made of. */
export type SeoDoc = {
  /** A news post, or what a coded page is for (page_seo.kind). */
  kind: "article" | PageKind;
  path: string;
  /** The <title> Google shows. */
  title: string;
  /** The page's main heading. */
  h1: string;
  h1Count: number;
  description: string;
  /** "main, secondary, …"; null = the page doesn't target a search phrase. */
  keywords: string | null;
  facts: BodyFacts;
  /** The share image (og:image; the cover for posts). alt null = not applicable. */
  cover: { url: string; alt: string | null; width?: number | null };
  /** Posts only: the short summary on /tin-tuc. */
  excerpt?: string;
  noindex: boolean;
  /** Published: changing the URL now costs rankings, so it isn't scored. */
  pathLocked: boolean;
  siblings: SeoSibling[];
  /** Live internal paths, to catch links to deleted posts. */
  knownPaths?: string[];
  /** Offer one-click fixes (the editor). */
  fixes?: { slug?: boolean; description?: boolean };
  /** Checks only the rendered page can make (canonical, sharing tags…); never scored. */
  template?: Check[];
};

/** What Google shows for a post: our <title> and description after fallbacks. */
export const TITLE_SUFFIXES: Record<Locale, string> = { vi: " | DVDL Đại Dương Ban Mê", en: " | DVDL Dai Duong Ban Me" };
export const TITLE_SUFFIX = TITLE_SUFFIXES.vi;
export const effectiveTitle = (i: { title: string; seoTitle: string; locale?: Locale }) =>
  i.seoTitle.trim() ? i.seoTitle.trim() : `${i.title.trim()}${TITLE_SUFFIXES[i.locale ?? "vi"]}`;
export const effectiveDescription = (i: { excerpt: string; metaDescription: string }) => i.metaDescription.trim() || i.excerpt.trim();

/** Google's desktop result: title in 20px Arial cut near 580px, description in 14px Arial near 920px. */
export const TITLE_MAX_PX = 580;
export const DESC_MAX_PX = 920;
export const DESC_MAX_CHARS = 160;
/** Average Arial glyph widths. Used everywhere (not the browser's measure) so scores agree. */
export const estimateWidth = (text: string, kind: "title" | "desc") => text.length * (kind === "title" ? 9.4 : 6.1);

/** "thuê xe Buôn Đôn, xe 7 chỗ" → ["thuê xe Buôn Đôn", "xe 7 chỗ"] */
export function parseKeywords(value: string): string[] {
  const seen = new Set<string>();
  return value
    .split(/[,;\n]/)
    .map((k) => k.replace(/\s+/g, " ").trim())
    .filter((k) => {
      const n = norm(k);
      if (!n || seen.has(n)) return false;
      seen.add(n);
      return true;
    });
}

export const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Linking words people leave out when they search: "thuê xe 7 chỗ tại Buôn Ma
 * Thuột" answers "thuê xe 7 chỗ buôn ma thuột", as it does for Google.
 */
const FILLER = /(?<![\p{L}\p{N}])(tại|ở|của|và|với|in|at|for|of|the|a|an|and|with)(?![\p{L}\p{N}])/gu;
const loose = (s: string) =>
  norm(s)
    .replace(/[–—:;,|()"“”]/g, " ")
    .replace(/(?<![\p{L}\p{N}])-|-(?![\p{L}\p{N}])/gu, " ")
    .replace(FILLER, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Whole-phrase matches, case-insensitive, ignoring linking words. */
function occurrences(haystack: string, needle: string): number {
  const n = loose(needle);
  if (!n) return 0;
  const h = loose(haystack);
  const boundary = (c: string | undefined) => !c || !/[\p{L}\p{N}]/u.test(c);
  let count = 0;
  let i = h.indexOf(n);
  while (i !== -1) {
    if (boundary(h[i - 1]) && boundary(h[i + n.length])) count++;
    i = h.indexOf(n, i + n.length);
  }
  return count;
}

const has = (haystack: string, needle: string) => occurrences(haystack, needle) > 0;
/** Where the keyword starts in the title (after linking words are dropped), or -1. */
const position = (haystack: string, needle: string) => loose(haystack).indexOf(loose(needle));

/** Link text that tells neither readers nor Google where the link goes. */
export const GENERIC_ANCHORS = new Set(["tại đây", "ở đây", "đây", "xem thêm", "xem tại đây", "bấm vào đây", "nhấn vào đây", "click", "click here", "link", "tại link", "here", "chi tiết", "xem chi tiết", "read more", "more"]);
/** Alt text that names no subject. */
const GENERIC_ALTS = new Set(["logo", "ảnh", "hình", "hình ảnh", "ảnh minh hoạ", "ảnh minh họa", "minh hoạ", "minh họa", "image", "img", "photo", "picture", "banner", "icon", "thumbnail", "untitled"]);
const isGenericAlt = (alt: string) => GENERIC_ALTS.has(norm(alt)) || /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(alt) || /^(img|image|dsc|photo)[_-]?\d+/i.test(alt);

/** First sentences of the intro, cut at a word to fit a description. */
export function descriptionFrom(text: string, max = 155): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const sentences = t.match(/[^.!?…]+[.!?…]+/g) ?? [];
  let out = "";
  for (const s of sentences) {
    if ((out + s).trim().length > max) break;
    out += s;
  }
  if (out.trim().length >= 100) return out.trim();
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:–-]+$/, "")}…`;
}

const sentencesOf = (text: string) => text.split(/(?<=[.!?…])\s+/).filter((s) => countWords(s) > 0);
const list = (items: string[], n = 2) => items.slice(0, n).map((t) => `"${t}"`).join(", ") + (items.length > n ? ` và ${items.length - n} trang khác` : "");
/** /tin-tuc/<slug> or /en/news/<slug>. */
export const isArticlePath = (p: string) => /^\/(tin-tuc|en\/news)\/[^/]+$/.test(p);

const pathOf = (href: string) => href.replace(/^https?:\/\/(www\.)?dvdldaiduong\.com/i, "").replace(/[?#].*$/, "").replace(/\/+$/, "") || "/";

/** Length thresholds by what the page is for. Everything else is the same for all pages. */
const WORDS: Record<SeoDoc["kind"], { good: number; ok: number }> = {
  article: { good: 800, ok: 400 },
  service: { good: 300, ok: 150 },
  // Booking, contact, about, the news index, legal pages: they do a job, not rank on depth.
  utility: { good: 150, ok: 75 },
  legal: { good: 150, ok: 75 },
};

export type SeoReport = { checks: Check[]; score: number; facts: BodyFacts; keywords: string[]; titlePx: number; descPx: number };

export function analyzeDoc(doc: SeoDoc): SeoReport {
  const { facts, title, description, siblings } = doc;
  const keywords = doc.keywords === null ? [] : parseKeywords(doc.keywords);
  const [kw = "", ...secondary] = keywords;
  const titlePx = estimateWidth(title, "title");
  const descPx = estimateWidth(description, "desc");
  const article = doc.kind === "article";
  const checks: Check[] = [];
  const add = (group: CheckGroup, id: string, label: string, status: CheckStatus, detail?: string, weight = 1, fix?: CheckFix) =>
    checks.push({ id, group, label, status, detail, weight, fix });

  // ── Keyword
  if (doc.keywords === null) {
    // A page that isn't meant to rank for a phrase (policy, contact).
  } else if (!kw) {
    add("kw", "kw", "Chưa có từ khóa chính", "bad", "Nhập cụm từ khách hay gõ trên Google, ví dụ \"thuê xe đi Buôn Đôn\". Thêm từ khóa phụ sau dấu phẩy.", 3);
  } else {
    const clash = siblings.filter((s) => s.keyword && loose(s.keyword) === loose(kw));
    const clashLive = clash.filter((s) => s.live);
    add(
      "kw",
      "kw-unique",
      clash.length ? "Từ khóa trùng với trang khác" : "Từ khóa chưa trang nào dùng",
      clashLive.length ? "bad" : clash.length ? "warn" : "good",
      clash.length ? `${list(clash.map((s) => s.label))} cũng nhắm từ này. Hai trang tranh nhau một từ khóa thì cả hai đều khó lên top: chọn góc khác, hoặc gộp lại.` : undefined,
      2,
    );

    const titleIdx = position(title, kw);
    add(
      "kw",
      "kw-title",
      "Từ khóa trong tiêu đề SEO",
      titleIdx === -1 ? "bad" : titleIdx <= 10 ? "good" : "warn",
      titleIdx === -1 ? "Google in đậm từ khóa trong tiêu đề, khách dễ bấm hơn." : titleIdx > 10 ? "Nên đưa từ khóa lên đầu tiêu đề." : undefined,
      2,
    );
    add("kw", "kw-h1", "Từ khóa trong tiêu đề trang (H1)", has(doc.h1, kw) ? "good" : "warn", "Tiêu đề lớn nhất trên trang nên chứa từ khóa.");
    add("kw", "kw-desc", "Từ khóa trong mô tả", has(description, kw) ? "good" : "bad", "Google in đậm từ khóa trong mô tả khi khớp với từ khách gõ.");

    // The URL has no accents, so "cho" there could be "chỗ": compare slugs, with and without linking words.
    const slugKw = toSlug(loose(kw));
    const pathSlug = toSlug(doc.path);
    const slugOk = Boolean(slugKw) && (pathSlug.includes(slugKw) || pathSlug.includes(toSlug(kw)));
    add(
      "kw",
      "kw-slug",
      "Từ khóa trong đường dẫn",
      slugOk ? "good" : "warn",
      slugOk ? undefined : doc.pathLocked ? "Trang đã lên Google: đổi đường dẫn bây giờ làm mất thứ hạng, nên mục này không tính điểm." : article ? `Gợi ý: ${doc.path.replace(/[^/]*$/, slugKw)}` : undefined,
      doc.pathLocked ? 0 : 1,
      !slugOk && doc.fixes?.slug && slugKw ? { label: "Dùng đường dẫn gợi ý", field: "slug", value: slugKw } : undefined,
    );
    add("kw", "kw-intro", "Từ khóa trong đoạn mở đầu", has(facts.firstParagraph, kw) ? "good" : "warn", "Nhắc từ khóa ngay trong đoạn đầu tiên.");
    const inHeading = facts.headings.some((h) => h.level <= 3 && has(h.text, kw));
    add("kw", "kw-heading", "Từ khóa trong tiêu đề phụ (H2/H3)", inHeading ? "good" : "warn", "Đặt từ khóa (hoặc biến thể) vào ít nhất một tiêu đề phụ.");

    // Times the phrase appears per 100 words, the usual way plugins count it.
    const n = occurrences(facts.text, kw);
    const density = facts.words ? (n * 100) / facts.words : 0;
    const short = facts.words < 300;
    add(
      "kw",
      "kw-density",
      short ? `Từ khóa xuất hiện ${n} lần` : `Mật độ từ khóa ${density.toFixed(1).replace(".", ",")}% (${n} lần)`,
      n === 0 ? "bad" : short ? (n >= 2 ? "good" : "warn") : density > 2.5 ? "warn" : density < 0.5 ? "warn" : "good",
      n === 0
        ? "Từ khóa chưa xuất hiện trong nội dung."
        : short
          ? n < 2 ? "Nhắc thêm một lần một cách tự nhiên." : undefined
          : density > 2.5 ? "Quá dày, đọc sẽ gượng. Dùng thêm từ đồng nghĩa." : density < 0.5 ? "Nhắc thêm vài lần một cách tự nhiên." : undefined,
    );

    const alts = [doc.cover.alt ?? "", ...facts.images.map((i) => i.alt)];
    if (alts.some(Boolean) || facts.images.length)
      add("kw", "kw-alt", "Từ khóa trong mô tả ảnh", alts.some((a) => has(a, kw)) ? "good" : "warn", "Ghi từ khóa vào alt của một ảnh, nếu đúng với ảnh đó.", 0.5);

    if (secondary.length) {
      const missing = secondary.filter((k) => !has(facts.text, k) && !facts.headings.some((h) => has(h.text, k)));
      add(
        "kw",
        "kw-secondary",
        `Từ khóa phụ: ${secondary.length - missing.length}/${secondary.length} có trong nội dung`,
        missing.length === 0 ? "good" : missing.length < secondary.length ? "warn" : "bad",
        missing.length ? `Chưa có: ${missing.map((k) => `"${k}"`).join(", ")}.` : undefined,
      );
    }
  }

  // ── Title & description
  const tl = title.length;
  const titleCut = titlePx > TITLE_MAX_PX;
  add(
    "meta",
    "title-len",
    tl ? `Tiêu đề SEO ${tl} ký tự` : "Thiếu tiêu đề SEO",
    !tl ? "bad" : titleCut ? (titlePx > TITLE_MAX_PX * 1.15 ? "bad" : "warn") : tl < 30 ? "warn" : "good",
    !tl ? "Google sẽ tự đặt tiêu đề cho trang." : titleCut ? "Quá dài, Google sẽ cắt bằng dấu \"…\". Nên dưới khoảng 60 ký tự, kể cả tên thương hiệu." : tl < 30 ? "Hơi ngắn, nên 30–60 ký tự." : undefined,
    2,
  );
  const sameTitle = tl ? siblings.filter((s) => s.title && norm(s.title) === norm(title)) : [];
  if (sameTitle.length) add("meta", "title-unique", "Tiêu đề SEO trùng trang khác", "bad", `Trùng với ${list(sameTitle.map((s) => s.label))}.`, 2);

  const dl = description.length;
  const descFix: CheckFix | undefined =
    doc.fixes?.description && facts.firstParagraph && (dl < 120 || dl > DESC_MAX_CHARS)
      ? { label: "Lấy từ đoạn mở đầu", field: "metaDescription", value: descriptionFrom(facts.firstParagraph) }
      : undefined;
  add(
    "meta",
    "desc-len",
    dl ? `Mô tả ${dl} ký tự` : "Chưa có mô tả",
    dl === 0 ? "bad" : dl >= 120 && dl <= DESC_MAX_CHARS ? "good" : "warn",
    dl === 0 ? "Google sẽ tự lấy một đoạn bất kỳ trên trang." : dl > DESC_MAX_CHARS ? "Google sẽ cắt bớt, nên 120–160 ký tự." : dl < 120 ? "Hơi ngắn, nên 120–160 ký tự để chiếm đủ chỗ trên Google." : undefined,
    2,
    descFix,
  );
  const sameDesc = dl ? siblings.filter((s) => s.description && norm(s.description) === norm(description)) : [];
  if (sameDesc.length) add("meta", "desc-unique", "Mô tả trùng trang khác", "warn", `Trùng với ${list(sameDesc.map((s) => s.label))}. Mỗi trang nên có mô tả riêng.`);

  const slug = doc.path.split("/").pop() ?? "";
  const slugWords = slug.split("-").filter(Boolean).length;
  if (slug) add("meta", "slug-len", "Đường dẫn ngắn gọn", slug.length <= 75 && slugWords <= 10 ? "good" : "warn", slug.length > 75 || slugWords > 10 ? "Nên dưới 75 ký tự, chỉ giữ các từ chính." : undefined, doc.pathLocked ? 0 : 0.5);
  if (doc.excerpt !== undefined && !doc.excerpt.trim()) add("meta", "excerpt", "Chưa có mô tả ngắn", "warn", "Mô tả ngắn hiện ở trang Tin tức và khi chia sẻ.", 0.5);
  if (doc.noindex) add("meta", "noindex", "Đang ẩn khỏi Google", "bad", "Trang có thẻ noindex, Google sẽ không đưa lên kết quả tìm kiếm.", 0);

  // ── Content
  add(
    "content",
    "h1",
    doc.h1Count === 1 ? "Có đúng một tiêu đề H1" : doc.h1Count ? `${doc.h1Count} tiêu đề H1` : "Thiếu tiêu đề H1",
    doc.h1Count === 1 && doc.h1 ? "good" : doc.h1Count > 1 ? "warn" : "bad",
    doc.h1Count === 0 ? "H1 là tiêu đề chính trên trang, Google dùng nó để hiểu trang nói về gì." : doc.h1Count > 1 ? "Mỗi trang nên chỉ có một H1." : undefined,
  );
  const w = facts.words;
  const need = WORDS[doc.kind];
  add(
    "content",
    "words",
    `${w.toLocaleString("vi-VN")} chữ`,
    w >= need.good ? "good" : w >= need.ok ? "warn" : "bad",
    w < need.good
      ? article
        ? `Bài hướng dẫn nên từ ${need.good} chữ để đủ sâu.`
        : doc.kind === "service"
          ? `Trang dịch vụ nên có từ ${need.good} chữ nội dung: giá, lộ trình, câu hỏi thường gặp…`
          : `Trang nên có từ ${need.good} chữ giải thích cho khách.`
      : undefined,
    2,
  );
  const h2 = facts.headings.filter((h) => h.level === 2).length;
  add("content", "headings", h2 ? `${h2} tiêu đề phụ H2` : "Chưa có tiêu đề phụ", h2 >= 2 ? "good" : h2 === 1 ? "warn" : "bad", h2 < 2 ? "Chia nội dung thành các mục có tiêu đề H2 rõ nghĩa." : undefined);
  let skipped = false;
  let prev = 1;
  for (const h of facts.headings) {
    if (h.level > prev + 1) skipped = true;
    prev = h.level;
  }
  if (skipped) add("content", "heading-order", "Tiêu đề nhảy cấp", "warn", "Có H3 đứng trước mọi H2, hoặc H4 không có H3 trước. Tiêu đề nên đi lần lượt H2 → H3.", 0.5);
  const dupHeadings = facts.headings.filter((h, i) => facts.headings.findIndex((o) => norm(o.text) === norm(h.text)) !== i);
  if (dupHeadings.length) add("content", "heading-dup", "Có tiêu đề phụ trùng nhau", "warn", `"${dupHeadings[0].text}" lặp lại.`, 0.5);

  const longSections = facts.sectionWords.filter((n) => n > 350).length;
  if (w >= 300)
    add("content", "sections", longSections ? `${longSections} đoạn dài hơn 350 chữ không có tiêu đề` : "Các mục có độ dài vừa phải", longSections ? "warn" : "good", longSections ? "Chèn tiêu đề phụ để người đọc lướt được." : undefined, 0.5);
  const longParas = facts.paragraphs.filter((p) => countWords(p) > 120).length;
  if (facts.paragraphs.length)
    add("content", "paragraphs", longParas ? `${longParas} đoạn văn quá dài` : "Đoạn văn ngắn gọn", longParas ? "warn" : "good", longParas ? "Trên điện thoại, đoạn trên 120 chữ thành một bức tường chữ. Tách đôi." : undefined, 0.5);
  const sentences = facts.paragraphs.flatMap(sentencesOf);
  const longSentences = sentences.filter((s) => countWords(s) > 30).length;
  if (sentences.length >= 5) {
    const share = longSentences / sentences.length;
    add("content", "sentences", share > 0.25 ? `${Math.round(share * 100)}% câu quá dài` : "Câu văn dễ đọc", share > 0.25 ? "warn" : "good", share > 0.25 ? "Nhiều câu trên 30 chữ. Ngắt bớt cho dễ đọc." : undefined, 0.5);
  }

  // ── Links
  const internalLinks = facts.links.filter((l) => isInternalLink(l.href));
  const internalTargets = new Set(internalLinks.map((l) => pathOf(l.href)));
  const known = new Set((doc.knownPaths ?? []).map(pathOf));
  const self = pathOf(doc.path);
  const dead = doc.knownPaths ? [...internalTargets].filter((p) => isArticlePath(p) && p !== self && !known.has(p)) : [];
  const internal = [...internalTargets].filter((p) => p !== self && !dead.includes(p)).length;
  add("links", "links-in", `${internal} link nội bộ`, internal >= 2 ? "good" : internal === 1 ? "warn" : "bad", internal < 2 ? "Link tới trang dịch vụ, bảng giá hoặc bài liên quan giúp Google hiểu cấu trúc site và giữ khách ở lại." : undefined, 2);
  if (dead.length) add("links", "links-dead", `${dead.length} link tới bài không tồn tại`, "bad", `${dead.slice(0, 3).join(", ")}: bài đã xóa, đổi đường dẫn hoặc chưa đăng.`, 2);
  if (internalTargets.has(self)) add("links", "links-self", "Trang tự link tới chính nó", "warn", undefined, 0.5);
  if (article) {
    const external = facts.links.length - internalLinks.length;
    add("links", "links-out", `${external} link ra ngoài`, external >= 1 ? "good" : "warn", external === 0 ? "Một link tới nguồn uy tín (trang du lịch tỉnh, bản đồ…) giúp bài đáng tin hơn." : undefined, 0.5);
  }
  const generic = facts.links.filter((l) => GENERIC_ANCHORS.has(norm(l.text).replace(/[.:…!]+$/, "")));
  if (facts.links.length)
    add(
      "links",
      "anchors",
      generic.length ? `${generic.length} link có chữ chung chung` : "Chữ trên link rõ nghĩa",
      generic.length ? "warn" : "good",
      generic.length ? `Thay "${generic[0].text}" bằng chữ nói rõ trang đích, ví dụ "bảng giá thuê xe 7 chỗ".` : undefined,
      0.5,
    );

  // ── Images
  const { cover } = doc;
  if (cover.alt === null) {
    add("images", "cover", cover.url ? "Có ảnh khi chia sẻ (og:image)" : "Thiếu ảnh khi chia sẻ (og:image)", cover.url ? "good" : "bad", cover.url ? undefined : "Facebook, Zalo hiện ảnh này khi ai đó chia sẻ link.");
  } else {
    add(
      "images",
      "cover",
      cover.url ? (cover.alt.trim() ? "Ảnh bìa có mô tả" : "Ảnh bìa thiếu mô tả") : "Chưa có ảnh bìa",
      cover.url ? (cover.alt.trim() ? "good" : "warn") : "bad",
      cover.url && !cover.alt.trim() ? "Thêm mô tả ảnh (alt)." : !cover.url ? "Ảnh bìa hiện khi chia sẻ Facebook, Zalo và trên Google Discover." : undefined,
    );
  }
  if (cover.url && cover.width)
    add(
      "images",
      "cover-size",
      `Ảnh bìa rộng ${cover.width}px`,
      cover.width >= 1200 ? "good" : "warn",
      cover.width < 1200 ? "Google Discover và Facebook cần ảnh rộng từ 1200px để hiện ảnh lớn." : undefined,
      // Not scored: only the editor can load the image to learn its width.
      0,
    );
  const images = facts.images;
  if (images.length) {
    const missing = images.filter((i) => !i.alt).length;
    add("images", "alts", missing ? `${missing}/${images.length} ảnh thiếu mô tả` : `${images.length} ảnh đều có mô tả`, missing ? "warn" : "good", missing ? (article ? "Điền ô \"Mô tả ảnh (alt)\" ngay dưới mỗi ảnh trong bài." : "Ảnh thiếu alt, Google không biết ảnh là gì.") : undefined);
    const vague = [...new Set(images.filter((i) => i.alt && isGenericAlt(i.alt)).map((i) => i.alt))];
    if (vague.length) add("images", "alts-generic", `${vague.length} ảnh có alt chung chung`, "warn", `${list(vague)}: nên nói ảnh cho thấy gì.`, 0.5);
    const seen = new Map<string, number>();
    for (const i of images) if (i.alt) seen.set(norm(i.alt), (seen.get(norm(i.alt)) ?? 0) + 1);
    const repeated = images.filter((i) => i.alt && seen.get(norm(i.alt))! > 1);
    if (images.length >= 2)
      add(
        "images",
        "alts-unique",
        repeated.length ? `${repeated.length} ảnh dùng chung một mô tả` : "Mỗi ảnh một mô tả riêng",
        repeated.length ? "warn" : "good",
        repeated.length ? `${list([...new Set(repeated.map((i) => i.alt))])} lặp cho nhiều ảnh. Alt nên tả đúng từng ảnh; lặp một cụm từ khóa bị coi là nhồi từ khóa.` : undefined,
      );
  } else if (article) {
    add("images", "alts", "Chưa có ảnh trong bài", "warn", "Ảnh thật về chuyến đi, xe, điểm đến giữ người đọc lâu hơn.");
  }

  for (const c of doc.template ?? []) checks.push({ ...c, group: "tech", weight: 0 });

  return { checks, score: scoreOf(checks), facts, keywords, titlePx, descPx };
}

/** 0–100: good counts fully, warn half, bad nothing, each by its weight. */
export function scoreOf(checks: { status: CheckStatus; weight: number }[]): number {
  const value = { good: 1, warn: 0.5, bad: 0 };
  const total = checks.reduce((s, c) => s + c.weight, 0);
  return total ? Math.round((checks.reduce((s, c) => s + value[c.status] * c.weight, 0) / total) * 100) : 0;
}

// ── News posts ──────────────────────────────────────────────────────────────

/** Another post, as the editor loads it. */
export type SiblingPost = {
  id: number;
  title: string;
  slug: string;
  seoTitle: string;
  metaDescription: string;
  excerpt: string;
  focusKeyword: string;
  status: "draft" | "published";
  /** Default "vi". Posts are only compared with posts in the same locale. */
  locale?: Locale;
};

export type SeoInput = {
  /** Default "vi": the post's URL is /tin-tuc/<slug>; "en" is /en/news/<slug>. */
  locale?: Locale;
  title: string;
  seoTitle: string;
  slug: string;
  excerpt: string;
  metaDescription: string;
  /** "main keyword, secondary, secondary": the first one is the focus. */
  focusKeyword: string;
  coverUrl: string;
  coverAlt: string;
  body: { content?: unknown[] } | null;
  noindex?: boolean;
  /** The post's slug as last saved while published, if it was. */
  publishedSlug?: string;
  /** Natural width of the cover image, once known. */
  coverWidth?: number | null;
  /** Every other post. */
  siblings?: SiblingPost[];
  /** Live internal paths (service pages, published posts), to catch dead links. */
  knownPaths?: string[];
  /** The coded pages' keywords (pageSibling), for the keyword clash check. */
  otherPages?: SeoSibling[];
};

export const postSibling = (p: SiblingPost): SeoSibling => ({
  path: postPath(p.locale ?? "vi", p.slug),
  label: p.title,
  title: effectiveTitle(p),
  description: effectiveDescription(p),
  keyword: parseKeywords(p.focusKeyword)[0] ?? "",
  live: p.status === "published",
});

/**
 * A coded page as a post sees it: only its keyword (from page_seo), so a post
 * can't quietly chase a service page's phrase. Its title and description
 * aren't known without the rendered page, so they don't take part.
 */
export const pageSibling = (row: { path: string; focusKeyword: string }): SeoSibling => ({
  path: row.path,
  label: `trang ${row.path}`,
  title: "",
  description: "",
  keyword: parseKeywords(row.focusKeyword)[0] ?? "",
  live: true,
});

export function postDoc(input: SeoInput): SeoDoc {
  const locked = Boolean(input.publishedSlug);
  return {
    kind: "article",
    path: postPath(input.locale ?? "vi", input.slug),
    title: effectiveTitle(input),
    h1: input.title,
    h1Count: input.title.trim() ? 1 : 0,
    description: effectiveDescription(input),
    keywords: input.focusKeyword,
    facts: bodyFacts(input.body),
    cover: { url: input.coverUrl, alt: input.coverAlt, width: input.coverWidth },
    excerpt: input.excerpt,
    noindex: Boolean(input.noindex),
    pathLocked: locked,
    siblings: [...(input.siblings ?? []).map(postSibling), ...(input.otherPages ?? [])],
    knownPaths: input.knownPaths,
    fixes: { slug: !locked, description: !input.metaDescription.trim() },
  };
}

/** A post's report: what the editor shows. */
export const analyzeSeo = (input: SeoInput): SeoReport => analyzeDoc(postDoc(input));

export type ScorablePost = SiblingPost & {
  coverUrl: string | null;
  coverAlt: string;
  body: SeoInput["body"];
  noindex: boolean;
};

/**
 * Every post's report, from the same inputs the editor gets (all other posts
 * and the coded pages' keywords as siblings, live link targets). The posts list and /admin/seo both use
 * this, so a post scores the same wherever it is shown.
 */
export function scorePosts(rows: ScorablePost[], knownPaths: string[], otherPages: SeoSibling[]): Map<number, SeoReport> {
  return new Map(
    rows.map((p) => [
      p.id,
      analyzeSeo({
        ...p,
        coverUrl: p.coverUrl ?? "",
        publishedSlug: p.status === "published" ? p.slug : undefined,
        siblings: rows.filter((o) => o.id !== p.id && (o.locale ?? "vi") === (p.locale ?? "vi")),
        knownPaths,
        otherPages,
      }),
    ]),
  );
}
