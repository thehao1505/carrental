import { bodyFacts, isInternalLink, toSlug, type BodyFacts } from "@/features/tin-tuc/post-text";

/**
 * The editor's SEO checklist. Pure and synchronous so it can rerun on every
 * keystroke. Thresholds follow common on-page practice (title ≤ 60 chars,
 * description 120–160, keyword early and in a subheading) rather than any
 * one plugin's scoring; Google does not publish a formula, so these are
 * guardrails, not a ranking promise.
 */

export type CheckStatus = "good" | "warn" | "bad";
export type Check = { id: string; label: string; status: CheckStatus; detail?: string };

export type SeoInput = {
  title: string;
  seoTitle: string;
  slug: string;
  excerpt: string;
  metaDescription: string;
  focusKeyword: string;
  coverUrl: string;
  coverAlt: string;
  body: { content?: unknown[] } | null;
};

/** What Google shows: our <title> and description after fallbacks. */
export const TITLE_SUFFIX = " | DVDL Đại Dương Ban Mê";
export const effectiveTitle = (i: Pick<SeoInput, "title" | "seoTitle">) => (i.seoTitle.trim() ? i.seoTitle.trim() : `${i.title.trim()}${TITLE_SUFFIX}`);
export const effectiveDescription = (i: Pick<SeoInput, "excerpt" | "metaDescription">) => (i.metaDescription.trim() || i.excerpt.trim());

const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

function occurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  const h = norm(haystack);
  const n = norm(needle);
  let count = 0;
  let i = h.indexOf(n);
  while (i !== -1) {
    const before = h[i - 1];
    const after = h[i + n.length];
    const boundary = (c: string | undefined) => !c || !/[\p{L}\p{N}]/u.test(c);
    if (boundary(before) && boundary(after)) count++;
    i = h.indexOf(n, i + n.length);
  }
  return count;
}

const has = (haystack: string, needle: string) => occurrences(haystack, needle) > 0;

export type SeoReport = { checks: Check[]; score: number; facts: BodyFacts };

export function analyzeSeo(input: SeoInput): SeoReport {
  const facts = bodyFacts(input.body);
  const kw = input.focusKeyword.trim();
  const title = effectiveTitle(input);
  const description = effectiveDescription(input);
  const checks: Check[] = [];
  const add = (id: string, label: string, status: CheckStatus, detail?: string) => checks.push({ id, label, status, detail });

  // Keyword
  if (!kw) {
    add("kw", "Chưa có từ khóa chính", "bad", "Nhập cụm từ khách hay gõ trên Google, ví dụ \"thuê xe đi Buôn Đôn\".");
  } else {
    const titleIdx = norm(title).indexOf(norm(kw));
    add(
      "kw-title",
      "Từ khóa trong tiêu đề SEO",
      titleIdx === -1 ? "bad" : titleIdx <= 10 ? "good" : "warn",
      titleIdx === -1 ? undefined : titleIdx > 10 ? "Nên đưa từ khóa lên đầu tiêu đề." : undefined,
    );
    add("kw-desc", "Từ khóa trong mô tả", has(description, kw) ? "good" : "bad");
    const slugKw = toSlug(kw);
    add("kw-slug", "Từ khóa trong đường dẫn", slugKw && input.slug.includes(slugKw) ? "good" : "warn", slugKw ? `Gợi ý: /tin-tuc/${slugKw}` : undefined);
    add("kw-intro", "Từ khóa trong đoạn mở đầu", has(facts.firstParagraph, kw) ? "good" : "warn", "Nhắc từ khóa ngay trong đoạn đầu tiên.");
    const inHeading = facts.headings.some((h) => has(h.text, kw));
    add("kw-heading", "Từ khóa trong tiêu đề phụ (H2/H3)", inHeading ? "good" : "warn");
    const n = occurrences(facts.text, kw);
    const kwWords = kw.split(/\s+/).length;
    const density = facts.words ? (n * kwWords * 100) / facts.words : 0;
    add(
      "kw-density",
      `Mật độ từ khóa ${density.toFixed(1).replace(".", ",")}% (${n} lần)`,
      n === 0 ? "bad" : density > 3 ? "warn" : density < 0.3 ? "warn" : "good",
      density > 3 ? "Quá dày, đọc sẽ gượng. Dùng thêm từ đồng nghĩa." : density < 0.3 ? "Nhắc thêm vài lần một cách tự nhiên." : undefined,
    );
  }

  // Title & description
  const tl = title.length;
  add("title-len", `Tiêu đề SEO ${tl} ký tự`, tl >= 30 && tl <= 60 ? "good" : tl > 70 || tl < 20 ? "bad" : "warn", tl > 60 ? "Google sẽ cắt bớt. Nên 30–60 ký tự." : tl < 30 ? "Hơi ngắn, nên 30–60 ký tự." : undefined);
  const dl = description.length;
  add(
    "desc-len",
    dl ? `Mô tả ${dl} ký tự` : "Chưa có mô tả",
    dl >= 120 && dl <= 160 ? "good" : dl === 0 ? "bad" : "warn",
    dl === 0 ? "Google sẽ tự lấy một đoạn bất kỳ." : dl > 160 ? "Google sẽ cắt bớt, nên 120–160 ký tự." : dl < 120 ? "Hơi ngắn, nên 120–160 ký tự." : undefined,
  );
  const sl = input.slug.length;
  add("slug-len", "Đường dẫn ngắn gọn", sl > 0 && sl <= 75 ? "good" : "warn", sl > 75 ? "Nên dưới 75 ký tự, bỏ bớt từ thừa." : undefined);

  // Content
  const w = facts.words;
  add("words", `${w.toLocaleString("vi-VN")} chữ`, w >= 800 ? "good" : w >= 400 ? "warn" : "bad", w < 800 ? "Bài hướng dẫn nên từ 800 chữ để đủ sâu." : undefined);
  const h2 = facts.headings.filter((h) => h.level === 2).length;
  add("headings", h2 ? `${h2} tiêu đề phụ H2` : "Chưa có tiêu đề phụ", h2 >= 2 ? "good" : h2 === 1 ? "warn" : "bad", h2 < 2 ? "Chia bài thành các mục bằng nút \"Tiêu đề lớn\"." : undefined);
  let skipped = false;
  let prev = 1;
  for (const h of facts.headings) {
    if (h.level > prev + 1) skipped = true;
    prev = h.level;
  }
  if (skipped) add("heading-order", "Tiêu đề nhảy cấp", "warn", "Có H4 mà không có H3 đứng trước, hoặc H3 trước H2.");

  // Links
  const internal = facts.links.filter((l) => isInternalLink(l.href)).length;
  const external = facts.links.length - internal;
  add("links-in", `${internal} link nội bộ`, internal >= 2 ? "good" : internal === 1 ? "warn" : "bad", internal < 2 ? "Link tới trang dịch vụ (thuê xe, bảng giá…) hoặc bài khác." : undefined);
  add("links-out", `${external} link ra ngoài`, external >= 1 ? "good" : "warn", external === 0 ? "Một link tới nguồn uy tín (trang du lịch tỉnh, bản đồ…) giúp bài đáng tin hơn." : undefined);

  // Images
  add("cover", "Ảnh bìa", input.coverUrl ? (input.coverAlt.trim() ? "good" : "warn") : "bad", input.coverUrl && !input.coverAlt.trim() ? "Thêm mô tả ảnh (alt)." : !input.coverUrl ? "Ảnh bìa hiện khi chia sẻ Facebook, Zalo." : undefined);
  const missingAlt = facts.images.filter((i) => !i.alt).length;
  if (facts.images.length) {
    add("alts", missingAlt ? `${missingAlt}/${facts.images.length} ảnh thiếu mô tả` : `${facts.images.length} ảnh đều có mô tả`, missingAlt ? "warn" : "good", missingAlt ? "Bấm vào ảnh trong bài, chọn \"Sửa mô tả ảnh\"." : undefined);
  } else {
    add("alts", "Chưa có ảnh trong bài", "warn", "Ảnh minh họa giữ người đọc lâu hơn.");
  }

  const weight = { good: 1, warn: 0.5, bad: 0 };
  const score = Math.round((checks.reduce((s, c) => s + weight[c.status], 0) / checks.length) * 100);
  return { checks, score, facts };
}
