/**
 * Reads the SEO-relevant facts out of a rendered page. Not a general HTML
 * parser: it walks tags with a regex, which is enough for the markup this site
 * renders itself (React output, quoted attributes, no stray `<` in text).
 * Text inside <script>, <style>, <noscript>, <template> and <svg> is skipped,
 * except JSON-LD, which is kept for the structured data check.
 */

export type PageImage = { src: string; alt: string | null; inMain: boolean };
export type PageAnchor = { href: string; text: string; inMain: boolean };
export type PageHeading = { level: number; text: string; inMain: boolean };
/** Headings and paragraphs inside <main>, in reading order. */
export type PageBlock = { kind: "h"; level: number; text: string } | { kind: "p"; text: string };

export type PageFacts = {
  lang: string;
  title: string;
  /** name="…" and property="…" metas, lower-cased keys. */
  meta: Record<string, string>;
  canonical: string | null;
  /** hreflang → href */
  alternates: Record<string, string>;
  jsonLd: string[];
  headings: PageHeading[];
  images: PageImage[];
  anchors: PageAnchor[];
  /** Visible text inside <main>, or the whole <body> when there is no <main>. */
  mainText: string;
  blocks: PageBlock[];
  hasMain: boolean;
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const clean = (s: string) => decodeEntities(s).replace(/\s+/g, " ").trim();

function attrs(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
  return out;
}

const RAW_TEXT = new Set(["script", "style", "noscript", "template", "svg", "textarea"]);
/** Tags whose start/end should separate words in extracted text. */
const BLOCK = /^(p|div|section|article|main|header|footer|nav|aside|h[1-6]|li|ul|ol|table|tr|td|th|br|figure|figcaption|blockquote|dd|dt|label|button)$/;

export function readPage(html: string): PageFacts {
  const facts: PageFacts = {
    lang: "",
    title: "",
    meta: {},
    canonical: null,
    alternates: {},
    jsonLd: [],
    headings: [],
    images: [],
    anchors: [],
    mainText: "",
    blocks: [],
    hasMain: false,
  };
  const bodyText: string[] = [];
  const mainText: string[] = [];
  let mainDepth = 0;
  let inBody = false;
  let heading: { level: number; text: string[]; inMain: boolean } | null = null;
  let anchor: { href: string; text: string[]; inMain: boolean; depth: number } | null = null;
  let anchorDepth = 0;
  let inTitle = false;
  const titleText: string[] = [];
  let para: string[] | null = null;

  const tagRe = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let last = 0;
  let m: RegExpExecArray | null;

  const text = (chunk: string) => {
    if (!chunk) return;
    if (inTitle) titleText.push(chunk);
    if (!inBody) return;
    bodyText.push(chunk);
    if (mainDepth > 0) mainText.push(chunk);
    heading?.text.push(chunk);
    anchor?.text.push(chunk);
    para?.push(chunk);
  };

  while ((m = tagRe.exec(html))) {
    text(html.slice(last, m.index));
    last = tagRe.lastIndex;
    if (m[0].startsWith("<!--")) continue;
    const closing = m[1] === "/";
    const name = m[2].toLowerCase();
    const a = closing ? {} : attrs(m[3]);

    if (!closing && RAW_TEXT.has(name) && !m[3].trimEnd().endsWith("/")) {
      const end = html.toLowerCase().indexOf(`</${name}`, last);
      const content = end === -1 ? "" : html.slice(last, end);
      if (name === "script" && (a.type ?? "").toLowerCase() === "application/ld+json") facts.jsonLd.push(content.trim());
      // An <svg> may carry a <title>, which is its accessible name inside a link.
      if (name === "svg" && anchor) {
        const t = content.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        if (t) anchor.text.push(t[1]);
      }
      if (end !== -1) {
        const close = html.indexOf(">", end);
        tagRe.lastIndex = last = close === -1 ? html.length : close + 1;
      }
      continue;
    }

    if (BLOCK.test(name)) text(" ");

    switch (name) {
      case "html":
        if (!closing) facts.lang = a.lang ?? "";
        break;
      case "body":
        inBody = !closing;
        break;
      case "title":
        if (!inBody) inTitle = !closing;
        break;
      case "meta":
        if (a.name) facts.meta[a.name.toLowerCase()] = a.content ?? "";
        if (a.property) facts.meta[a.property.toLowerCase()] = a.content ?? "";
        break;
      case "link": {
        const rel = (a.rel ?? "").toLowerCase().split(/\s+/);
        if (rel.includes("canonical")) facts.canonical = a.href ?? "";
        if (rel.includes("alternate") && a.hreflang) facts.alternates[a.hreflang.toLowerCase()] = a.href ?? "";
        break;
      }
      case "p":
        if (!closing && !para && mainDepth > 0) para = [];
        else if (closing && para) {
          const t = clean(para.join(""));
          if (t) facts.blocks.push({ kind: "p", text: t });
          para = null;
        }
        break;
      case "main":
        if (closing) mainDepth = Math.max(0, mainDepth - 1);
        else {
          mainDepth++;
          facts.hasMain = true;
        }
        break;
      case "img":
        if (inBody) {
          facts.images.push({ src: a.src ?? "", alt: "alt" in a ? a.alt.trim() : null, inMain: mainDepth > 0 });
          // An image inside a link names the link.
          if (anchor && a.alt) anchor.text.push(` ${a.alt} `);
        }
        break;
      case "a":
        if (!closing) {
          anchorDepth++;
          if (!anchor && a.href !== undefined) anchor = { href: a.href, text: a["aria-label"] ? [a["aria-label"]] : [], inMain: mainDepth > 0, depth: anchorDepth };
        } else {
          if (anchor && anchor.depth === anchorDepth) {
            facts.anchors.push({ href: anchor.href, text: clean(anchor.text.join("")), inMain: anchor.inMain });
            anchor = null;
          }
          anchorDepth = Math.max(0, anchorDepth - 1);
        }
        break;
      default:
        if (/^h[1-6]$/.test(name)) {
          if (!closing) heading = { level: Number(name[1]), text: [], inMain: mainDepth > 0 };
          else if (heading) {
            const text = clean(heading.text.join(""));
            facts.headings.push({ level: heading.level, text, inMain: heading.inMain });
            if (heading.inMain) facts.blocks.push({ kind: "h", level: heading.level, text });
            heading = null;
          }
        }
    }
  }
  text(html.slice(last));

  facts.title = clean(titleText.join(""));
  facts.mainText = clean((facts.hasMain ? mainText : bodyText).join(""));
  return facts;
}
