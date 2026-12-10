import type { ReactNode } from "react";
import Image from "next/image";
import type { PostBody as PostBodyDoc } from "@/db/schema";
import { bodyFacts } from "./post-text";

/**
 * Renders a post body saved by the /admin editor (Tiptap JSON) as server
 * components. Hand-written rather than Tiptap's own renderer so body images go
 * through next/image and the markup carries the site's classes. Unknown node
 * types render their children, so nothing typed in the editor disappears.
 */

type Mark = { type: string; attrs?: Record<string, unknown> };
type Node = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: Node[];
  text?: string;
  marks?: Mark[];
};

/** Links may go to the web, a phone number, an email, or a path on this site. */
function safeHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const href = value.trim();
  if (/^(https?:|mailto:|tel:|\/(?!\/)|#)/i.test(href)) return href;
  return null;
}

function renderText(node: Node, key: number): ReactNode {
  let out: ReactNode = node.text ?? "";
  for (const mark of node.marks ?? []) {
    switch (mark.type) {
      case "bold":
        out = <strong>{out}</strong>;
        break;
      case "italic":
        out = <em>{out}</em>;
        break;
      case "underline":
        out = <u>{out}</u>;
        break;
      case "strike":
        out = <s>{out}</s>;
        break;
      case "code":
        out = <code className="rounded bg-gray-100 px-1 text-[0.9em]">{out}</code>;
        break;
      case "link": {
        const href = safeHref(mark.attrs?.href);
        if (href) {
          const external = /^https?:/i.test(href) && !href.includes("dvdldaiduong.com");
          out = (
            <a
              href={href}
              className="text-forest-600 underline underline-offset-2 hover:text-forest-500"
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {out}
            </a>
          );
        }
        break;
      }
    }
  }
  return <span key={key}>{out}</span>;
}

/** Anchor ids for headings, in document order (same ids as the contents box). */
type Ctx = { ids: string[]; next: number };

function renderChildren(nodes: Node[] | undefined, inList = false, ctx?: Ctx): ReactNode[] {
  return (nodes ?? []).map((n, i) => renderNode(n, i, inList, ctx));
}

function renderNode(node: Node, key: number, inList: boolean, ctx?: Ctx): ReactNode {
  switch (node.type) {
    case "text":
      return renderText(node, key);
    case "hardBreak":
      return <br key={key} />;
    case "paragraph":
      if (!node.content?.length) return null;
      return (
        <p key={key} className={inList ? "mb-1" : "text-gray-700 leading-relaxed mb-4"}>
          {renderChildren(node.content)}
        </p>
      );
    case "heading": {
      const level = Number(node.attrs?.level) || 2;
      const children = renderChildren(node.content);
      // Empty headings get no id: bodyFacts skips them too.
      const hasText = (node.content ?? []).some((c) => (c.text ?? "").trim() || c.content);
      const id = ctx && hasText ? ctx.ids[ctx.next++] : undefined;
      const anchor = { id, className: "scroll-mt-24" };
      if (level <= 1)
        return (
          <h2 key={key} {...anchor} className="scroll-mt-24 text-3xl font-bold text-forest-700 mt-8 mb-4">
            {children}
          </h2>
        );
      if (level === 2)
        return (
          <h2 key={key} {...anchor} className="scroll-mt-24 text-2xl font-bold text-forest-600 mt-7 mb-3">
            {children}
          </h2>
        );
      if (level === 3)
        return (
          <h3 key={key} {...anchor} className="scroll-mt-24 text-xl font-semibold text-forest-600 mt-6 mb-2">
            {children}
          </h3>
        );
      return (
        <h4 key={key} {...anchor} className="scroll-mt-24 text-lg font-semibold text-gray-800 mt-5 mb-2">
          {children}
        </h4>
      );
    }
    case "blockquote":
      return (
        <blockquote key={key} className="border-l-4 border-forest-400 pl-4 italic text-gray-600 my-4">
          {renderChildren(node.content, false, ctx)}
        </blockquote>
      );
    case "bulletList":
      return (
        <ul key={key} className="list-disc pl-6 space-y-1 mb-4 text-gray-700">
          {renderChildren(node.content, true)}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key} className="list-decimal pl-6 space-y-1 mb-4 text-gray-700">
          {renderChildren(node.content, true)}
        </ol>
      );
    case "listItem":
      return <li key={key}>{renderChildren(node.content, true)}</li>;
    case "horizontalRule":
      return <hr key={key} className="my-8 border-gray-200" />;
    case "image": {
      const src = typeof node.attrs?.src === "string" ? node.attrs.src : null;
      if (!src) return null;
      // Articles exist only on the Vietnamese site, so the fallback alt is Vietnamese.
      // eslint-disable-next-line no-restricted-syntax
      const alt = typeof node.attrs?.alt === "string" && node.attrs.alt ? node.attrs.alt : "Ảnh minh hoạ";
      return (
        <div key={key} className="my-6">
          <Image
            src={src}
            alt={alt}
            width={1400}
            height={788}
            sizes="(max-width: 768px) 100vw, 768px"
            className="rounded-xl w-full h-auto object-cover"
          />
        </div>
      );
    }
    default:
      return <div key={key}>{renderChildren(node.content, inList, ctx)}</div>;
  }
}

export function PostBody({ body }: { body: PostBodyDoc }) {
  const ctx: Ctx = { ids: bodyFacts(body).headings.map((h) => h.id), next: 0 };
  return <>{renderChildren(body.content as Node[] | undefined, false, ctx)}</>;
}
