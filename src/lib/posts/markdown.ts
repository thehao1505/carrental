import { marked, type Token, type Tokens } from "marked";
import type { PostBody } from "@/db/schema";

/**
 * Markdown ↔ the Tiptap JSON the /admin editor saves (see
 * src/features/tin-tuc/post-body.tsx for the node types the site renders).
 * Used by the MCP endpoint so an AI assistant can write posts in Markdown.
 *
 * Only what the editor itself can produce comes out: headings 2–4 (the post
 * title is the page's H1, so "#" becomes H2), paragraphs, bold, italic,
 * strike, inline code, links, lists, quotes, rules and block images. Tables
 * and raw HTML have no node in the editor and are flattened to text.
 */

type Mark = { type: string; attrs?: Record<string, unknown> };
export type TiptapNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  text?: string;
  marks?: Mark[];
};

// ---------------------------------------------------------------- Markdown → Tiptap

function textNode(text: string, marks: Mark[]): TiptapNode | null {
  if (!text) return null;
  return marks.length ? { type: "text", text, marks } : { type: "text", text };
}

/** Inline tokens → inline nodes, with images kept as `image` nodes for the caller to hoist. */
function inline(tokens: Token[] | undefined, marks: Mark[] = []): TiptapNode[] {
  const out: TiptapNode[] = [];
  const push = (n: TiptapNode | null) => n && out.push(n);
  for (const t of tokens ?? []) {
    switch (t.type) {
      case "text": {
        const tt = t as Tokens.Text;
        if (tt.tokens?.length) out.push(...inline(tt.tokens, marks));
        else push(textNode(decode(tt.text), marks));
        break;
      }
      case "escape":
        push(textNode((t as Tokens.Escape).text, marks));
        break;
      case "strong":
        out.push(...inline((t as Tokens.Strong).tokens, [...marks, { type: "bold" }]));
        break;
      case "em":
        out.push(...inline((t as Tokens.Em).tokens, [...marks, { type: "italic" }]));
        break;
      case "del":
        out.push(...inline((t as Tokens.Del).tokens, [...marks, { type: "strike" }]));
        break;
      case "codespan":
        push(textNode(decode((t as Tokens.Codespan).text), [...marks, { type: "code" }]));
        break;
      case "link": {
        const lt = t as Tokens.Link;
        out.push(...inline(lt.tokens, [...marks, { type: "link", attrs: { href: lt.href, target: null, rel: null } }]));
        break;
      }
      case "image": {
        const it = t as Tokens.Image;
        out.push({ type: "image", attrs: { src: it.href, alt: it.text || null, title: it.title || null } });
        break;
      }
      case "br":
        out.push({ type: "hardBreak" });
        break;
      case "html":
        push(textNode(stripTags((t as Tokens.HTML).text), marks));
        break;
      default:
        if ("text" in t && typeof t.text === "string") push(textNode(decode(t.text), marks));
    }
  }
  return out;
}

/** A paragraph's inline nodes, split so every image becomes its own block. */
function paragraphs(nodes: TiptapNode[]): TiptapNode[] {
  const blocks: TiptapNode[] = [];
  let run: TiptapNode[] = [];
  const flush = () => {
    while (run[0]?.type === "hardBreak") run.shift();
    while (run.at(-1)?.type === "hardBreak") run.pop();
    if (run.some((n) => n.type !== "text" || n.text?.trim())) blocks.push({ type: "paragraph", content: run });
    run = [];
  };
  for (const n of nodes) {
    if (n.type === "image") {
      flush();
      blocks.push(n);
    } else run.push(n);
  }
  flush();
  return blocks;
}

function blocks(tokens: Token[] | undefined): TiptapNode[] {
  const out: TiptapNode[] = [];
  for (const t of tokens ?? []) {
    switch (t.type) {
      case "space":
      case "def":
        break;
      case "heading": {
        const h = t as Tokens.Heading;
        const content = inline(h.tokens).filter((n) => n.type !== "image");
        if (content.length) out.push({ type: "heading", attrs: { level: Math.min(4, Math.max(2, h.depth)) }, content });
        break;
      }
      case "paragraph":
        out.push(...paragraphs(inline((t as Tokens.Paragraph).tokens)));
        break;
      case "text": {
        // Tight list items hold bare text tokens instead of paragraphs.
        const tt = t as Tokens.Text;
        out.push(...paragraphs(tt.tokens?.length ? inline(tt.tokens) : inline([tt])));
        break;
      }
      case "blockquote": {
        const content = blocks((t as Tokens.Blockquote).tokens);
        if (content.length) out.push({ type: "blockquote", content });
        break;
      }
      case "list": {
        const l = t as Tokens.List;
        const items = l.items.map((item) => {
          const content = blocks(item.tokens);
          return { type: "listItem", content: content.length ? content : [{ type: "paragraph" }] };
        });
        if (!items.length) break;
        out.push(
          l.ordered
            ? { type: "orderedList", attrs: { start: typeof l.start === "number" ? l.start : 1 }, content: items }
            : { type: "bulletList", content: items },
        );
        break;
      }
      case "hr":
        out.push({ type: "horizontalRule" });
        break;
      case "code": {
        // The site has no code-block style; keep each line as its own paragraph.
        for (const line of (t as Tokens.Code).text.split("\n")) {
          if (line.trim()) out.push({ type: "paragraph", content: [{ type: "text", text: line }] });
        }
        break;
      }
      case "table": {
        const tb = t as Tokens.Table;
        const row = (cells: Tokens.TableCell[], marks: Mark[] = []) => {
          const content: TiptapNode[] = [];
          cells.forEach((c, i) => {
            if (i) content.push({ type: "text", text: " · " });
            content.push(...inline(c.tokens, marks).filter((n) => n.type !== "image"));
          });
          return content;
        };
        out.push({ type: "paragraph", content: row(tb.header, [{ type: "bold" }]) });
        const rows = tb.rows.map((r) => ({ type: "listItem", content: [{ type: "paragraph", content: row(r) }] }));
        if (rows.length) out.push({ type: "bulletList", content: rows });
        break;
      }
      case "html": {
        const text = stripTags((t as Tokens.HTML).text).trim();
        if (text) out.push({ type: "paragraph", content: [{ type: "text", text }] });
        break;
      }
      default:
        if ("tokens" in t && Array.isArray(t.tokens)) out.push(...paragraphs(inline(t.tokens as Token[])));
    }
  }
  return out;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };

function decode(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+\d*);/gi, (m, e: string) => {
    if (ENTITIES[e.toLowerCase()]) return ENTITIES[e.toLowerCase()];
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return m;
  });
}

function stripTags(html: string): string {
  return decode(html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, ""));
}

export function markdownToDoc(markdown: string): PostBody {
  const tokens = marked.lexer(markdown.replace(/\r\n?/g, "\n"), { gfm: true });
  return { type: "doc", content: blocks(tokens) };
}

// ---------------------------------------------------------------- Tiptap → Markdown

function escapeText(text: string): string {
  return text.replace(/([\\`*_[\]])/g, "\\$1");
}

function inlineMd(nodes: TiptapNode[] | undefined): string {
  let out = "";
  for (const n of nodes ?? []) {
    if (n.type === "hardBreak") {
      out += "  \n";
      continue;
    }
    if (n.type !== "text") {
      out += inlineMd(n.content);
      continue;
    }
    const marks = n.marks ?? [];
    const isCode = marks.some((m) => m.type === "code");
    let s = isCode ? `\`${n.text ?? ""}\`` : escapeText(n.text ?? "");
    for (const m of marks) {
      if (m.type === "bold") s = `**${s}**`;
      else if (m.type === "italic") s = `*${s}*`;
      else if (m.type === "strike") s = `~~${s}~~`;
      else if (m.type === "underline") s = `<u>${s}</u>`;
    }
    const link = marks.find((m) => m.type === "link");
    if (link && typeof link.attrs?.href === "string") s = `[${s}](${link.attrs.href})`;
    out += s;
  }
  return out;
}

function blockMd(node: TiptapNode, indent = ""): string {
  const children = (nodes: TiptapNode[] | undefined, ind = indent) =>
    (nodes ?? []).map((c) => blockMd(c, ind)).filter(Boolean).join("\n\n");
  switch (node.type) {
    case "paragraph":
      return indent + inlineMd(node.content).replace(/\n/g, `\n${indent}`);
    case "heading":
      return `${indent}${"#".repeat(Math.min(4, Math.max(2, Number(node.attrs?.level) || 2)))} ${inlineMd(node.content)}`;
    case "blockquote":
      return children(node.content, "")
        .split("\n")
        .map((l) => `${indent}> ${l}`.trimEnd())
        .join("\n");
    case "bulletList":
    case "orderedList": {
      const start = Number(node.attrs?.start) || 1;
      return (node.content ?? [])
        .map((item, i) => {
          const bullet = node.type === "orderedList" ? `${start + i}. ` : "- ";
          const body = children(item.content, indent + " ".repeat(bullet.length)).trimStart();
          return indent + bullet + body;
        })
        .join("\n");
    }
    case "horizontalRule":
      return `${indent}---`;
    case "image": {
      const src = typeof node.attrs?.src === "string" ? node.attrs.src : "";
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      return src ? `${indent}![${alt}](${src})` : "";
    }
    case "codeBlock":
      return `${indent}\`\`\`\n${inlineMd(node.content)}\n${indent}\`\`\``;
    default:
      return node.content ? children(node.content) : inlineMd([node]);
  }
}

export function docToMarkdown(body: PostBody): string {
  return ((body.content ?? []) as TiptapNode[])
    .map((n) => blockMd(n))
    .filter((s) => s.trim())
    .join("\n\n");
}

/** Every image node in the document, for re-hosting their files. */
export function docImages(body: PostBody): TiptapNode[] {
  const found: TiptapNode[] = [];
  const walk = (nodes: TiptapNode[] | undefined) => {
    for (const n of nodes ?? []) {
      if (n.type === "image") found.push(n);
      walk(n.content);
    }
  };
  walk(body.content as TiptapNode[] | undefined);
  return found;
}
