/**
 * Reads a post body (Tiptap JSON) without rendering it: plain text, headings
 * with stable anchor ids, links and images. Shared by the public article page
 * (table of contents, word count for schema) and the editor's SEO checks, so
 * both count the same way.
 */

export type BodyNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: BodyNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
};

export type Heading = { level: number; text: string; id: string };
export type BodyLink = { href: string; text: string };
export type BodyImage = { src: string; alt: string };

export type BodyFacts = {
  /** Paragraph-separated plain text. */
  text: string;
  firstParagraph: string;
  /** Paragraph texts in order (list items included), for readability checks. */
  paragraphs: string[];
  /** Words under each heading; the first entry is the text before any heading. */
  sectionWords: number[];
  words: number;
  headings: Heading[];
  links: BodyLink[];
  images: BodyImage[];
};

/** "Đi Buôn Đôn thế nào?" → "di-buon-don-the-nao" (anchor ids, slug checks). */
export function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function textOf(node: BodyNode): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return " ";
  return (node.content ?? []).map(textOf).join("");
}

export const countWords = (text: string) => (text.match(/[\p{L}\p{N}]+/gu) ?? []).length;

/** Anchor ids for headings, unique within the post: "lo-trinh", "lo-trinh-2". */
export function headingIds(texts: string[]): string[] {
  const seen = new Map<string, number>();
  return texts.map((t) => {
    const base = toSlug(t) || "muc";
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  });
}

export function bodyFacts(doc: { content?: unknown[] } | null | undefined): BodyFacts {
  const blocks: string[] = [];
  const rawHeadings: { level: number; text: string }[] = [];
  const links: BodyLink[] = [];
  const images: BodyImage[] = [];
  const paragraphs: string[] = [];
  const sectionWords: number[] = [0];
  let firstParagraph = "";

  const walk = (node: BodyNode) => {
    if (node.type === "text") {
      const link = node.marks?.find((m) => m.type === "link");
      if (link && typeof link.attrs?.href === "string") links.push({ href: link.attrs.href, text: node.text ?? "" });
      return;
    }
    if (node.type === "image") {
      if (typeof node.attrs?.src === "string") images.push({ src: node.attrs.src, alt: String(node.attrs?.alt ?? "").trim() });
      return;
    }
    if (node.type === "heading") {
      const text = textOf(node).trim();
      if (text) {
        rawHeadings.push({ level: Number(node.attrs?.level) || 2, text });
        sectionWords.push(0);
      }
      blocks.push(text);
    } else if (node.type === "paragraph") {
      const text = textOf(node).trim();
      if (text) {
        blocks.push(text);
        paragraphs.push(text);
        sectionWords[sectionWords.length - 1] += countWords(text);
        if (!firstParagraph) firstParagraph = text;
      }
    }
    node.content?.forEach(walk);
  };
  ((doc?.content ?? []) as BodyNode[]).forEach(walk);

  const text = blocks.join("\n");
  const ids = headingIds(rawHeadings.map((h) => h.text));
  return {
    text,
    firstParagraph,
    paragraphs,
    sectionWords,
    words: countWords(text),
    headings: rawHeadings.map((h, i) => ({ ...h, id: ids[i] })),
    links,
    images,
  };
}

/** Links to this site: relative paths or the site's own host. */
export const isInternalLink = (href: string) => /^\/(?!\/)/.test(href) || /^https?:\/\/(www\.)?dvdldaiduong\.com/i.test(href);
