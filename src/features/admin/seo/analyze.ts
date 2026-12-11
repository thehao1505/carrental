import { bodyFacts, countWords, isInternalLink, toSlug, type BodyFacts } from "@/features/tin-tuc/post-text";

/**
 * The editor's SEO checklist. Pure and synchronous so it can rerun on every
 * keystroke, and importable on the server (the posts list scores every post).
 * Thresholds follow common on-page practice (title fits ~580px, description
 * 120–160 chars, keyword early and in a subheading) rather than any one
 * plugin's scoring; Google does not publish a formula, so these are
 * guardrails, not a ranking promise.
 */

export type CheckStatus = "good" | "warn" | "bad";
export type CheckGroup = "kw" | "meta" | "content" | "links" | "images";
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
};

/** Another post, for duplicate keyword / title / description checks. */
export type SiblingPost = {
  id: number;
  title: string;
  slug: string;
  seoTitle: string;
  metaDescription: string;
  excerpt: string;
  focusKeyword: string;
  status: "draft" | "published";
};

export type SeoInput = {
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
  /** Pixel width of the text as Google draws it; falls back to an estimate. */
  measure?: (text: string, kind: "title" | "desc") => number;
};

/** What Google shows: our <title> and description after fallbacks. */
export const TITLE_SUFFIX = " | DVDL Đại Dương Ban Mê";
export const effectiveTitle = (i: Pick<SeoInput, "title" | "seoTitle">) => (i.seoTitle.trim() ? i.seoTitle.trim() : `${i.title.trim()}${TITLE_SUFFIX}`);
export const effectiveDescription = (i: Pick<SeoInput, "excerpt" | "metaDescription">) => (i.metaDescription.trim() || i.excerpt.trim());

/** Google's desktop result: title in 20px Arial cut near 580px, description in 14px Arial near 920px. */
export const TITLE_MAX_PX = 580;
export const DESC_MAX_PX = 920;
/** Average Arial glyph widths, for when no canvas is around (server). */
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

/** Whole-phrase matches, case-insensitive, respecting Vietnamese letters as word characters. */
function occurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  const h = norm(haystack);
  const n = norm(needle);
  if (!n) return 0;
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

/** Link text that tells neither readers nor Google where the link goes. */
export const GENERIC_ANCHORS = new Set(["tại đây", "ở đây", "đây", "xem thêm", "xem tại đây", "bấm vào đây", "nhấn vào đây", "click", "click here", "link", "tại link", "here", "chi tiết", "xem chi tiết"]);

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
const list = (items: string[], n = 2) => items.slice(0, n).map((t) => `"${t}"`).join(", ") + (items.length > n ? ` và ${items.length - n} bài khác` : "");

export type SeoReport = { checks: Check[]; score: number; facts: BodyFacts; keywords: string[]; titlePx: number; descPx: number };

export function analyzeSeo(input: SeoInput): SeoReport {
  const facts = bodyFacts(input.body);
  const keywords = parseKeywords(input.focusKeyword);
  const [kw = "", ...secondary] = keywords;
  const title = effectiveTitle(input);
  const description = effectiveDescription(input);
  const measure = input.measure ?? estimateWidth;
  const titlePx = measure(title, "title");
  const descPx = measure(description, "desc");
  const siblings = input.siblings ?? [];
  const checks: Check[] = [];
  const add = (group: CheckGroup, id: string, label: string, status: CheckStatus, detail?: string, weight = 1, fix?: CheckFix) =>
    checks.push({ id, group, label, status, detail, weight, fix });
  const slugLocked = Boolean(input.publishedSlug);

  // ── Keyword
  if (!kw) {
    add("kw", "kw", "Chưa có từ khóa chính", "bad", "Nhập cụm từ khách hay gõ trên Google, ví dụ \"thuê xe đi Buôn Đôn\". Thêm từ khóa phụ sau dấu phẩy.", 3);
  } else {
    const clash = siblings.filter((p) => parseKeywords(p.focusKeyword)[0] && norm(parseKeywords(p.focusKeyword)[0]) === norm(kw));
    const clashLive = clash.filter((p) => p.status === "published");
    add(
      "kw",
      "kw-unique",
      clash.length ? "Từ khóa trùng với bài khác" : "Từ khóa chưa bài nào dùng",
      clashLive.length ? "bad" : clash.length ? "warn" : "good",
      clash.length ? `${list(clash.map((p) => p.title))} cũng nhắm từ này. Hai bài tranh nhau một từ khóa thì cả hai đều khó lên top: chọn góc khác, hoặc gộp bài.` : undefined,
      2,
    );

    const titleIdx = norm(title).indexOf(norm(kw));
    add(
      "kw",
      "kw-title",
      "Từ khóa trong tiêu đề SEO",
      titleIdx === -1 ? "bad" : titleIdx <= 10 ? "good" : "warn",
      titleIdx === -1 ? "Google in đậm từ khóa trong tiêu đề, khách dễ bấm hơn." : titleIdx > 10 ? "Nên đưa từ khóa lên đầu tiêu đề." : undefined,
      2,
    );
    add("kw", "kw-desc", "Từ khóa trong mô tả", has(description, kw) ? "good" : "bad", "Google in đậm từ khóa trong mô tả khi khớp với từ khách gõ.");

    const slugKw = toSlug(kw);
    const slugOk = Boolean(slugKw) && input.slug.includes(slugKw);
    add(
      "kw",
      "kw-slug",
      "Từ khóa trong đường dẫn",
      slugOk ? "good" : "warn",
      slugOk ? undefined : slugLocked ? "Bài đã đăng: chỉ nên đổi đường dẫn khi thật cần." : `Gợi ý: /tin-tuc/${slugKw}`,
      1,
      !slugOk && !slugLocked && slugKw ? { label: "Dùng đường dẫn gợi ý", field: "slug", value: slugKw } : undefined,
    );
    add("kw", "kw-intro", "Từ khóa trong đoạn mở đầu", has(facts.firstParagraph, kw) ? "good" : "warn", "Nhắc từ khóa ngay trong đoạn đầu tiên.");
    const inHeading = facts.headings.some((h) => h.level <= 3 && has(h.text, kw));
    add("kw", "kw-heading", "Từ khóa trong tiêu đề phụ (H2/H3)", inHeading ? "good" : "warn", "Đặt từ khóa (hoặc biến thể) vào ít nhất một tiêu đề lớn.");

    // Times the phrase appears per 100 words, the usual way plugins count it.
    const n = occurrences(facts.text, kw);
    const density = facts.words ? (n * 100) / facts.words : 0;
    const shortPost = facts.words < 300;
    add(
      "kw",
      "kw-density",
      shortPost ? `Từ khóa xuất hiện ${n} lần` : `Mật độ từ khóa ${density.toFixed(1).replace(".", ",")}% (${n} lần)`,
      n === 0 ? "bad" : shortPost ? (n >= 2 ? "good" : "warn") : density > 2.5 ? "warn" : density < 0.5 ? "warn" : "good",
      n === 0
        ? "Từ khóa chưa xuất hiện trong bài."
        : shortPost
          ? n < 2 ? "Nhắc thêm một lần một cách tự nhiên." : undefined
          : density > 2.5 ? "Quá dày, đọc sẽ gượng. Dùng thêm từ đồng nghĩa." : density < 0.5 ? "Nhắc thêm vài lần một cách tự nhiên." : undefined,
    );

    const alts = [input.coverAlt, ...facts.images.map((i) => i.alt)];
    add("kw", "kw-alt", "Từ khóa trong mô tả ảnh", alts.some((a) => has(a, kw)) ? "good" : "warn", "Ghi từ khóa vào mô tả (alt) của ảnh bìa hoặc một ảnh trong bài, nếu đúng với ảnh.", 0.5);

    if (secondary.length) {
      const missing = secondary.filter((k) => !has(facts.text, k) && !facts.headings.some((h) => has(h.text, k)));
      add(
        "kw",
        "kw-secondary",
        `Từ khóa phụ: ${secondary.length - missing.length}/${secondary.length} có trong bài`,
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
    `Tiêu đề SEO ${tl} ký tự`,
    titleCut ? (titlePx > TITLE_MAX_PX * 1.15 ? "bad" : "warn") : tl < 30 ? "warn" : "good",
    titleCut ? "Quá dài, Google sẽ cắt bằng dấu \"…\". Rút gọn, hoặc tự viết tiêu đề SEO ngắn hơn." : tl < 30 ? "Hơi ngắn, nên 30–60 ký tự." : undefined,
    2,
  );
  const sameTitle = siblings.filter((p) => norm(effectiveTitle(p)) === norm(title));
  if (sameTitle.length) add("meta", "title-unique", "Tiêu đề SEO trùng bài khác", "bad", `Trùng với ${list(sameTitle.map((p) => p.title))}.`, 2);

  const dl = description.length;
  const descFix: CheckFix | undefined =
    !input.metaDescription.trim() && facts.firstParagraph && (dl < 120 || descPx > DESC_MAX_PX)
      ? { label: "Lấy từ đoạn mở đầu", field: "metaDescription", value: descriptionFrom(facts.firstParagraph) }
      : undefined;
  add(
    "meta",
    "desc-len",
    dl ? `Mô tả ${dl} ký tự` : "Chưa có mô tả",
    dl === 0 ? "bad" : dl >= 120 && descPx <= DESC_MAX_PX ? "good" : "warn",
    dl === 0 ? "Google sẽ tự lấy một đoạn bất kỳ trong bài." : descPx > DESC_MAX_PX ? "Google sẽ cắt bớt, nên 120–160 ký tự." : dl < 120 ? "Hơi ngắn, nên 120–160 ký tự để chiếm đủ chỗ trên Google." : undefined,
    2,
    descFix,
  );
  const sameDesc = dl ? siblings.filter((p) => norm(effectiveDescription(p)) === norm(description)) : [];
  if (sameDesc.length) add("meta", "desc-unique", "Mô tả trùng bài khác", "warn", `Trùng với ${list(sameDesc.map((p) => p.title))}. Mỗi bài nên có mô tả riêng.`);

  const sl = input.slug.length;
  const slugWords = input.slug.split("-").filter(Boolean).length;
  add("meta", "slug-len", "Đường dẫn ngắn gọn", sl > 0 && sl <= 75 && slugWords <= 10 ? "good" : "warn", sl > 75 || slugWords > 10 ? "Nên dưới 75 ký tự, chỉ giữ các từ chính." : undefined, 0.5);
  if (!input.excerpt.trim()) add("meta", "excerpt", "Chưa có mô tả ngắn", "warn", "Mô tả ngắn hiện ở trang Tin tức và khi chia sẻ.", 0.5);
  if (input.noindex) add("meta", "noindex", "Đang ẩn khỏi Google", "bad", "Bỏ chọn \"Ẩn khỏi Google\" ở dưới nếu muốn bài lên kết quả tìm kiếm.", 0);

  // ── Content
  const w = facts.words;
  add("content", "words", `${w.toLocaleString("vi-VN")} chữ`, w >= 800 ? "good" : w >= 400 ? "warn" : "bad", w < 800 ? "Bài hướng dẫn nên từ 800 chữ để đủ sâu." : undefined, 2);
  const h2 = facts.headings.filter((h) => h.level === 2).length;
  add("content", "headings", h2 ? `${h2} tiêu đề phụ H2` : "Chưa có tiêu đề phụ", h2 >= 2 ? "good" : h2 === 1 ? "warn" : "bad", h2 < 2 ? "Chia bài thành các mục bằng nút \"Tiêu đề lớn\". Từ 3 mục, trang bài tự hiện mục lục." : undefined);
  let skipped = false;
  let prev = 1;
  for (const h of facts.headings) {
    if (h.level > prev + 1) skipped = true;
    prev = h.level;
  }
  if (skipped) add("content", "heading-order", "Tiêu đề nhảy cấp", "warn", "Có tiêu đề nhỏ (H3) đứng trước mọi tiêu đề lớn (H2), hoặc H4 không có H3 trước.", 0.5);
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
  const pathOf = (href: string) => href.replace(/^https?:\/\/(www\.)?dvdldaiduong\.com/i, "").replace(/[?#].*$/, "").replace(/\/+$/, "") || "/";
  const internalTargets = new Set(internalLinks.map((l) => pathOf(l.href)));
  const known = new Set((input.knownPaths ?? []).map(pathOf));
  const self = `/tin-tuc/${input.slug}`;
  const dead = input.knownPaths ? [...internalTargets].filter((p) => p.startsWith("/tin-tuc/") && p !== self && !known.has(p)) : [];
  // Distinct live pages linked, not counting dead links or the post itself.
  const internal = [...internalTargets].filter((p) => p !== self && !dead.includes(p)).length;
  add("links", "links-in", `${internal} link nội bộ`, internal >= 2 ? "good" : internal === 1 ? "warn" : "bad", internal < 2 ? "Link tới trang dịch vụ (thuê xe, bảng giá…) hoặc bài khác. Bấm nút link trên thanh công cụ để chọn nhanh." : undefined, 2);
  if (dead.length) add("links", "links-dead", `${dead.length} link tới bài không tồn tại`, "bad", `${dead.slice(0, 3).join(", ")}: bài đã xóa, đổi đường dẫn hoặc chưa đăng.`, 2);
  if (internalTargets.has(self)) add("links", "links-self", "Bài tự link tới chính nó", "warn", undefined, 0.5);

  const external = facts.links.length - internalLinks.length;
  add("links", "links-out", `${external} link ra ngoài`, external >= 1 ? "good" : "warn", external === 0 ? "Một link tới nguồn uy tín (trang du lịch tỉnh, bản đồ…) giúp bài đáng tin hơn." : undefined, 0.5);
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
  add(
    "images",
    "cover",
    input.coverUrl ? (input.coverAlt.trim() ? "Ảnh bìa có mô tả" : "Ảnh bìa thiếu mô tả") : "Chưa có ảnh bìa",
    input.coverUrl ? (input.coverAlt.trim() ? "good" : "warn") : "bad",
    input.coverUrl && !input.coverAlt.trim() ? "Thêm mô tả ảnh (alt)." : !input.coverUrl ? "Ảnh bìa hiện khi chia sẻ Facebook, Zalo và trên Google Discover." : undefined,
  );
  if (input.coverUrl && input.coverWidth)
    add(
      "images",
      "cover-size",
      `Ảnh bìa rộng ${input.coverWidth}px`,
      input.coverWidth >= 1200 ? "good" : "warn",
      input.coverWidth < 1200 ? "Google Discover và Facebook cần ảnh rộng từ 1200px để hiện ảnh lớn." : undefined,
      0.5,
    );
  const missingAlt = facts.images.filter((i) => !i.alt).length;
  if (facts.images.length) {
    add("images", "alts", missingAlt ? `${missingAlt}/${facts.images.length} ảnh thiếu mô tả` : `${facts.images.length} ảnh đều có mô tả`, missingAlt ? "warn" : "good", missingAlt ? "Bấm vào ảnh trong bài, chọn nút \"Sửa mô tả ảnh\"." : undefined);
    const seen = new Map<string, number>();
    for (const i of facts.images) if (i.alt) seen.set(norm(i.alt), (seen.get(norm(i.alt)) ?? 0) + 1);
    const repeated = facts.images.filter((i) => i.alt && seen.get(norm(i.alt))! > 1).length;
    if (facts.images.length >= 2)
      add(
        "images",
        "alts-unique",
        repeated ? `${repeated} ảnh dùng chung một mô tả` : "Mỗi ảnh một mô tả riêng",
        repeated ? "warn" : "good",
        repeated ? "Mô tả ảnh nên nói ảnh đó cho thấy gì. Lặp một cụm từ khóa cho nhiều ảnh khác nhau bị Google coi là nhồi từ khóa." : undefined,
      );
  } else {
    add("images", "alts", "Chưa có ảnh trong bài", "warn", "Ảnh thật về chuyến đi, xe, điểm đến giữ người đọc lâu hơn.");
  }

  return { checks, score: scoreOf(checks), facts, keywords, titlePx, descPx };
}

/** 0–100: good counts fully, warn half, bad nothing, each by its weight. */
export function scoreOf(checks: { status: CheckStatus; weight: number }[]): number {
  const value = { good: 1, warn: 0.5, bad: 0 };
  const total = checks.reduce((s, c) => s + c.weight, 0);
  return total ? Math.round((checks.reduce((s, c) => s + value[c.status] * c.weight, 0) / total) * 100) : 0;
}
