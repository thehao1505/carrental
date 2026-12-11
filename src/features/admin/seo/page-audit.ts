import { estimateWidth, GENERIC_ANCHORS, norm, scoreOf, TITLE_MAX_PX, type CheckStatus } from "./analyze";
import type { PageFacts } from "./html";

/**
 * The SEO checklist for any rendered page (service pages, legal pages, news
 * posts, both languages), read from the HTML Google gets. The post editor has
 * its own, keyword-aware checklist (analyze.ts); this one needs no keyword, so
 * it can score every URL in the sitemap. Same scoring: good 1, warn ½, bad 0,
 * each weighted.
 */

export type PageCheckGroup = "meta" | "content" | "images" | "links" | "social" | "tech";
export type PageCheck = { id: string; group: PageCheckGroup; label: string; status: CheckStatus; detail?: string; weight: number };

export const PAGE_GROUP_LABEL: Record<PageCheckGroup, string> = {
  meta: "Tiêu đề & mô tả",
  content: "Nội dung",
  images: "Hình ảnh",
  links: "Liên kết",
  social: "Chia sẻ mạng xã hội",
  tech: "Kỹ thuật",
};

/** How a failing check reads in the site-wide "fix first" list. */
export const ISSUE_LABEL: Record<string, string> = {
  noindex: "Trang trong sitemap bị chặn Google",
  title: "Tiêu đề (title) quá dài, quá ngắn hoặc thiếu",
  "title-unique": "Tiêu đề trùng giữa các trang",
  description: "Mô tả (meta description) quá dài, quá ngắn hoặc thiếu",
  "description-unique": "Mô tả trùng giữa các trang",
  h1: "Thiếu H1 hoặc có nhiều H1",
  h2: "Ít hoặc chưa có tiêu đề phụ H2",
  "heading-order": "Tiêu đề nhảy cấp",
  "heading-empty": "Tiêu đề không có chữ",
  words: "Nội dung mỏng",
  "alt-missing": "Ảnh không có alt",
  "alt-generic": "Ảnh có alt chung chung",
  "alt-unique": "Nhiều ảnh dùng chung một alt",
  "alt-long": "Alt quá dài",
  internal: "Ít link nội bộ trong nội dung",
  "anchor-generic": "Link có chữ chung chung",
  "anchor-empty": "Link không có chữ",
  og: "Thiếu thẻ chia sẻ mạng xã hội (og:image…)",
  canonical: "Canonical thiếu hoặc trỏ sai",
  hreflang: "Liên kết ngôn ngữ (hreflang) chưa đúng",
  lang: "Thiếu khai báo ngôn ngữ",
  schema: "Dữ liệu có cấu trúc thiếu hoặc lỗi",
  status: "Trang lỗi hoặc chuyển hướng",
};

export type PageContext = {
  url: string;
  /** Every URL in the sitemap. */
  sitemap: ReadonlySet<string>;
  /** Other pages with the same <title> / description. */
  sameTitle: string[];
  sameDescription: string[];
};

/** Alt text that names no subject: what a CMS or a hurried editor fills in. */
const GENERIC_ALTS = new Set(["logo", "ảnh", "hình", "hình ảnh", "ảnh minh hoạ", "ảnh minh họa", "minh hoạ", "minh họa", "image", "img", "photo", "picture", "banner", "icon", "thumbnail", "untitled"]);
const isGenericAlt = (alt: string) => GENERIC_ALTS.has(norm(alt)) || /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(alt) || /^(img|image|dsc|photo)[_-]?\d+/i.test(alt);

/** The file behind a next/image URL, so one picture at two sizes counts once. */
const fileOf = (src: string) => {
  const m = src.match(/[?&]url=([^&]+)/);
  return m ? decodeURIComponent(m[1]) : src;
};

const words = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const pathOf = (href: string) => href.replace(/^https?:\/\/(www\.)?dvdldaiduong\.com/i, "").replace(/[?#].*$/, "").replace(/\/+$/, "") || "/";
const sameUrl = (a: string, b: string) => a.replace(/\/+$/, "") === b.replace(/\/+$/, "");
const quote = (items: string[], n = 2) => items.slice(0, n).map((t) => `"${t}"`).join(", ") + (items.length > n ? ` và ${items.length - n} chỗ khác` : "");
const pathList = (items: string[], n = 3) => items.slice(0, n).join(", ") + (items.length > n ? ` và ${items.length - n} trang khác` : "");

export function auditPage(page: PageFacts, ctx: PageContext): { checks: PageCheck[]; score: number } {
  const checks: PageCheck[] = [];
  const add = (group: PageCheckGroup, id: string, label: string, status: CheckStatus, detail?: string, weight = 1) =>
    checks.push({ id, group, label, status, detail, weight });

  // ── Title & description
  const robots = (page.meta.robots ?? "").toLowerCase();
  if (/noindex/.test(robots)) add("meta", "noindex", "Trang đang chặn Google (noindex)", "bad", "Trang có trong sitemap nhưng bảo Google đừng đưa lên kết quả tìm kiếm. Một trong hai đang sai.", 3);

  const title = page.title;
  const titlePx = estimateWidth(title, "title");
  add(
    "meta",
    "title",
    title ? `Tiêu đề ${title.length} ký tự` : "Thiếu thẻ title",
    !title ? "bad" : titlePx > TITLE_MAX_PX * 1.15 ? "bad" : titlePx > TITLE_MAX_PX || title.length < 30 ? "warn" : "good",
    !title ? "Google sẽ tự đặt tiêu đề cho trang." : titlePx > TITLE_MAX_PX ? "Quá dài, Google sẽ cắt bằng dấu \"…\". Nên dưới khoảng 60 ký tự." : title.length < 30 ? "Hơi ngắn, nên 30–60 ký tự để nói rõ trang về gì." : undefined,
    2,
  );
  if (ctx.sameTitle.length) add("meta", "title-unique", "Tiêu đề trùng trang khác", "bad", `Trùng với ${pathList(ctx.sameTitle)}. Mỗi trang cần một tiêu đề riêng.`, 2);

  const desc = page.meta.description ?? "";
  add(
    "meta",
    "description",
    desc ? `Mô tả ${desc.length} ký tự` : "Thiếu mô tả (meta description)",
    !desc ? "bad" : desc.length >= 120 && desc.length <= 160 ? "good" : "warn",
    !desc ? "Google sẽ tự lấy một đoạn bất kỳ trên trang." : desc.length > 160 ? "Dài quá, Google sẽ cắt bớt. Nên 120–160 ký tự." : desc.length < 120 ? "Hơi ngắn, nên 120–160 ký tự để chiếm đủ chỗ trên Google." : undefined,
    2,
  );
  if (ctx.sameDescription.length) add("meta", "description-unique", "Mô tả trùng trang khác", "warn", `Trùng với ${pathList(ctx.sameDescription)}.`);

  // ── Content
  const h1s = page.headings.filter((h) => h.level === 1);
  add(
    "content",
    "h1",
    h1s.length === 1 ? "Có đúng một tiêu đề H1" : h1s.length ? `${h1s.length} tiêu đề H1` : "Thiếu tiêu đề H1",
    h1s.length === 1 ? (h1s[0].text ? "good" : "bad") : h1s.length ? "warn" : "bad",
    h1s.length === 0 ? "H1 là tiêu đề chính trên trang, Google dùng nó để hiểu trang nói về gì." : h1s.length > 1 ? `Nên chỉ một: ${quote(h1s.map((h) => h.text))}.` : h1s[0].text ? undefined : "H1 không có chữ.",
    2,
  );
  const content = page.headings.filter((h) => h.inMain || !page.hasMain);
  const h2 = content.filter((h) => h.level === 2).length;
  add("content", "h2", h2 ? `${h2} tiêu đề phụ H2` : "Chưa có tiêu đề phụ H2", h2 >= 2 ? "good" : h2 === 1 ? "warn" : "bad", h2 < 2 ? "Chia nội dung thành các mục có tiêu đề H2 rõ nghĩa (ví dụ \"Bảng giá thuê xe 7 chỗ\")." : undefined);
  let prev = 1;
  let skip: string | null = null;
  for (const h of content) {
    if (!skip && h.level > prev + 1) skip = `H${h.level} "${h.text}" đứng ngay sau H${prev}`;
    prev = h.level;
  }
  if (skip) add("content", "heading-order", "Tiêu đề nhảy cấp", "warn", `${skip}. Tiêu đề nên đi lần lượt H1 → H2 → H3.`, 0.5);
  const empty = page.headings.filter((h) => !h.text).length;
  if (empty) add("content", "heading-empty", `${empty} tiêu đề không có chữ`, "warn", undefined, 0.5);

  const w = words(page.mainText);
  add("content", "words", `${w.toLocaleString("vi-VN")} chữ nội dung`, w >= 300 ? "good" : w >= 150 ? "warn" : "bad", w < 300 ? "Trang mỏng nội dung khó lên top. Thêm thông tin thật: giá, lộ trình, câu hỏi thường gặp…" : undefined, 1.5);

  // ── Images (each picture once: the logo is in both header and footer)
  const bySrc = new Map<string, (typeof page.images)[number]>();
  for (const i of page.images) {
    const src = fileOf(i.src);
    if (src && !bySrc.has(src)) bySrc.set(src, i);
  }
  const images = [...bySrc.values()];
  if (images.length) {
    const noAlt = images.filter((i) => i.alt === null);
    add("images", "alt-missing", noAlt.length ? `${noAlt.length}/${images.length} ảnh không có alt` : `${images.length} ảnh đều có alt`, noAlt.length ? "bad" : "good", noAlt.length ? "Thiếu alt, Google không biết ảnh là gì và trình đọc màn hình đọc tên file." : undefined, 1.5);
    const generic = images.filter((i) => i.alt && isGenericAlt(i.alt));
    if (generic.length) add("images", "alt-generic", `${generic.length} ảnh có alt chung chung`, "warn", `${quote([...new Set(generic.map((i) => i.alt!))])}: nên nói ảnh cho thấy gì, ví dụ "Logo DVDL Đại Dương Ban Mê".`);
    // Content only: the header and footer logos rightly share the brand name.
    const described = images.filter((i) => i.alt && (i.inMain || !page.hasMain));
    const counts = new Map<string, number>();
    for (const i of described) counts.set(norm(i.alt!), (counts.get(norm(i.alt!)) ?? 0) + 1);
    const dupes = described.filter((i) => counts.get(norm(i.alt!))! > 1);
    const repeated = [...new Set(dupes.map((i) => i.alt!))];
    if (described.length >= 2)
      add(
        "images",
        "alt-unique",
        repeated.length ? `${dupes.length} ảnh khác nhau dùng chung alt` : "Mỗi ảnh một alt riêng",
        repeated.length ? "warn" : "good",
        repeated.length ? `${quote(repeated)} lặp cho nhiều ảnh. Alt nên tả đúng từng ảnh; lặp một cụm từ khóa là nhồi từ khóa.` : undefined,
      );
    const long = images.filter((i) => (i.alt ?? "").length > 125);
    if (long.length) add("images", "alt-long", `${long.length} ảnh có alt quá dài`, "warn", "Nên dưới 125 ký tự; trình đọc màn hình đọc hết.", 0.5);
  }

  // ── Links
  const mainAnchors = page.anchors.filter((a) => a.inMain || !page.hasMain);
  const internal = new Set(
    mainAnchors
      .filter((a) => a.href.startsWith("/") || /^https?:\/\/(www\.)?dvdldaiduong\.com/i.test(a.href))
      .map((a) => pathOf(a.href))
      .filter((p) => p !== pathOf(ctx.url)),
  );
  add("links", "internal", `${internal.size} link nội bộ trong nội dung`, internal.size >= 3 ? "good" : internal.size ? "warn" : "bad", internal.size < 3 ? "Link sang trang dịch vụ, bảng giá, bài viết liên quan giúp Google hiểu cấu trúc site và giữ khách ở lại." : undefined);
  const generic = mainAnchors.filter((a) => GENERIC_ANCHORS.has(norm(a.text).replace(/[.:…!]+$/, "")));
  if (generic.length) add("links", "anchor-generic", `${generic.length} link có chữ chung chung`, "warn", `Thay ${quote([...new Set(generic.map((a) => a.text))])} bằng chữ nói rõ trang đích.`, 0.5);
  const unnamed = page.anchors.filter((a) => !a.text && !a.href.startsWith("#"));
  if (unnamed.length) add("links", "anchor-empty", `${unnamed.length} link không có chữ`, "warn", `Link chỉ có biểu tượng cần aria-label, ví dụ ${pathList([...new Set(unnamed.map((a) => a.href))], 2)}.`, 0.5);

  // ── Social
  const og = ["og:title", "og:description", "og:image"].filter((k) => !page.meta[k]);
  add("social", "og", og.length ? `Thiếu ${og.join(", ")}` : "Đủ ảnh, tiêu đề, mô tả khi chia sẻ", og.includes("og:image") ? "bad" : og.length ? "warn" : "good", og.length ? "Facebook, Zalo dùng các thẻ này để hiện khung xem trước khi ai đó chia sẻ link." : undefined);

  // ── Technical
  const canonical = page.canonical;
  add(
    "tech",
    "canonical",
    !canonical ? "Thiếu canonical" : sameUrl(canonical, ctx.url) ? "Canonical trỏ đúng trang" : "Canonical trỏ sang trang khác",
    !canonical ? "warn" : sameUrl(canonical, ctx.url) ? "good" : "bad",
    !canonical ? "Canonical cho Google biết đâu là địa chỉ chính của trang." : !sameUrl(canonical, ctx.url) ? `Trỏ tới ${canonical}: Google sẽ bỏ trang này và chỉ giữ trang kia.` : undefined,
    2,
  );
  const alt = Object.entries(page.alternates);
  if (alt.length) {
    const self = alt.some(([, href]) => sameUrl(href, ctx.url));
    const dead = alt.filter(([, href]) => !ctx.sitemap.has(href.replace(/\/+$/, "")) && !ctx.sitemap.has(href));
    const status: CheckStatus = !self || dead.length ? "bad" : page.alternates["x-default"] ? "good" : "warn";
    add(
      "tech",
      "hreflang",
      status === "good" ? "Liên kết bản tiếng Việt / tiếng Anh đúng" : "Liên kết ngôn ngữ (hreflang) chưa đúng",
      status,
      !self ? "Danh sách hreflang không có chính trang này." : dead.length ? `Trỏ tới trang không có trong sitemap: ${dead.map(([, h]) => h).join(", ")}.` : !page.alternates["x-default"] ? "Thiếu x-default." : undefined,
      0.5,
    );
  }
  if (!page.lang) add("tech", "lang", "Thiếu khai báo ngôn ngữ", "warn", "Thẻ <html> cần lang=\"vi\" hoặc lang=\"en\".", 0.5);
  const invalid = page.jsonLd.filter((j) => {
    try {
      JSON.parse(j);
      return false;
    } catch {
      return true;
    }
  });
  add(
    "tech",
    "schema",
    !page.jsonLd.length ? "Chưa có dữ liệu có cấu trúc" : invalid.length ? `${invalid.length} khối dữ liệu có cấu trúc bị lỗi` : `${page.jsonLd.length} khối dữ liệu có cấu trúc`,
    !page.jsonLd.length ? "warn" : invalid.length ? "bad" : "good",
    !page.jsonLd.length ? "Dữ liệu có cấu trúc (JSON-LD) giúp Google hiện thêm thông tin như đánh giá, giá, đường dẫn trang." : invalid.length ? "JSON không đọc được, Google sẽ bỏ qua." : undefined,
  );

  return { checks, score: scoreOf(checks) };
}
