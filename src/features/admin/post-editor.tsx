"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import ImageExtension from "@tiptap/extension-image";
import {
  Bold,
  Captions,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";
import type { Post } from "@/db/schema";
import { savePost, type PostState } from "@/app/admin/(panel)/posts/actions";
import { slugify } from "./slugify";
import { SeoPanel } from "./seo/seo-panel";
import type { SeoSibling, SiblingPost } from "./seo/analyze";
import { LinkDialog, type LinkTarget } from "./link-dialog";
import { uploadImage } from "./upload-image";
import { postPath } from "@/lib/i18n/routes";

const field = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-forest-500 focus:outline-none";

/** Date → "YYYY-MM-DDTHH:mm" in Vietnam time, for <input type="datetime-local">. */
function toLocalInput(d: Date | null): string {
  if (!d) return "";
  const vn = new Date(new Date(d).getTime() + 7 * 3600_000);
  return vn.toISOString().slice(0, 16);
}

type Props = {
  post?: Pick<
    Post,
    "id" | "locale" | "title" | "slug" | "excerpt" | "coverUrl" | "coverAlt" | "body" | "status" | "publishedAt" | "seoTitle" | "metaDescription" | "focusKeyword" | "noindex"
  >;
  /** A new English translation of this Vietnamese post: its cover is offered as the starting point. */
  translationOf?: Pick<Post, "id" | "coverUrl">;
  /** Pages on this site offered in the link dialog. */
  linkTargets: LinkTarget[];
  /** Other posts, for the duplicate keyword / title / description checks. */
  siblings: SiblingPost[];
  /** The coded pages' keywords, for the keyword clash check. */
  otherPages: SeoSibling[];
};

export function PostEditor({ post, translationOf, linkTargets, siblings, otherPages }: Props) {
  const [state, action, pending] = useActionState<PostState, FormData>(savePost, {});
  const locale = post?.locale ?? (translationOf ? "en" : "vi");
  const en = locale === "en";
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [coverUrl, setCoverUrl] = useState(post?.coverUrl ?? translationOf?.coverUrl ?? "");
  const [coverAlt, setCoverAlt] = useState(post?.coverAlt ?? "");
  const [coverSize, setCoverSize] = useState<{ url: string; width: number } | null>(null);
  const [seo, setSeo] = useState({
    seoTitle: post?.seoTitle ?? "",
    metaDescription: post?.metaDescription ?? "",
    focusKeyword: post?.focusKeyword ?? "",
    noindex: post?.noindex ?? false,
  });
  const [body, setBody] = useState<{ content?: unknown[] } | null>(post?.body ?? null);
  const [linkDialog, setLinkDialog] = useState<{ href: string } | null>(null);
  const bodyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState<"draft" | "published">(post?.status ?? "draft");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [dirty, setDirty] = useState(false);
  const bodyRef = useRef<HTMLInputElement>(null);
  const wasPublished = post?.status === "published";
  const knownPaths = useMemo(() => linkTargets.map((t) => t.href), [linkTargets]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      ImageExtension,
    ],
    content: (post?.body ?? { type: "doc", content: [{ type: "paragraph" }] }) as JSONContent,
    editorProps: { attributes: { class: "post-editor-content", "aria-label": "Nội dung bài viết", lang: locale } },
    onUpdate: ({ editor: e }) => {
      setDirty(true);
      // The SEO checks read the body; a short pause keeps typing smooth.
      if (bodyTimer.current) clearTimeout(bodyTimer.current);
      bodyTimer.current = setTimeout(() => setBody(e.getJSON()), 400);
    },
    onCreate: ({ editor: e }) => setBody(e.getJSON()),
  });

  useEffect(() => {
    if (state.savedAt) setDirty(false);
  }, [state.savedAt]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const upload = async (file: File) => {
    setUploading(true);
    setUploadError("");
    try {
      return await uploadImage(file);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Tải ảnh lên thất bại.");
      return null;
    } finally {
      setUploading(false);
    }
  };

  return (
    <form
      action={action}
      onChange={() => setDirty(true)}
      onSubmit={() => {
        if (bodyRef.current && editor) bodyRef.current.value = JSON.stringify(editor.getJSON());
      }}
      className="grid gap-5 lg:grid-cols-[1fr_300px]"
    >
      {post && <input type="hidden" name="id" value={post.id} />}
      {!post && translationOf && <input type="hidden" name="translationOf" value={translationOf.id} />}
      <input type="hidden" name="body" ref={bodyRef} />
      <input type="hidden" name="coverUrl" value={coverUrl} />

      <div className="min-w-0 space-y-4">
        <input
          name="title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
          placeholder={en ? "Tiêu đề bài viết (tiếng Anh)" : "Tiêu đề bài viết"}
          lang={locale}
          required
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-xl font-bold focus:border-forest-500 focus:outline-none"
        />
        <div className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-300">
          <Toolbar
            editor={editor}
            onImage={upload}
            onLink={() => setLinkDialog({ href: (editor?.getAttributes("link").href as string | undefined) ?? "" })}
          />
          <EditorContent editor={editor} />
        </div>
        {uploadError && <p role="alert" className="text-sm text-red-700">{uploadError}</p>}
        <LinkDialog
          open={linkDialog !== null}
          initialHref={linkDialog?.href ?? ""}
          targets={linkTargets}
          onClose={() => setLinkDialog(null)}
          onSubmit={(href) => {
            const chain = editor?.chain().focus().extendMarkRange("link");
            if (href) chain?.setLink({ href }).run();
            else chain?.unsetLink().run();
            setLinkDialog(null);
          }}
        />
      </div>

      <div className="space-y-4">
        <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-black/5">
          <div className="flex gap-2" role="radiogroup" aria-label="Trạng thái">
            {(["draft", "published"] as const).map((s) => (
              <label key={s} className={`flex-1 cursor-pointer rounded-lg px-3 py-2 text-center text-sm ${status === s ? "bg-forest-500 font-semibold text-white" : "bg-gray-50 text-gray-700"}`}>
                <input type="radio" name="status" value={s} checked={status === s} onChange={() => setStatus(s)} className="sr-only" />
                {s === "draft" ? "Nháp" : "Đăng"}
              </label>
            ))}
          </div>
          <label className="block text-sm">
            <span className="text-gray-600">Ngày đăng (giờ Việt Nam)</span>
            <input type="datetime-local" name="publishedAt" defaultValue={toLocalInput(post?.publishedAt ?? null)} className={field} />
            <span className="mt-1 block text-xs text-gray-500">Để trống = đăng ngay. Chọn ngày tương lai để hẹn giờ.</span>
          </label>
          <button disabled={pending || uploading} className="w-full rounded-lg bg-forest-500 px-4 py-2.5 font-semibold text-lemon-500 disabled:opacity-60">
            {pending ? "Đang lưu…" : "Lưu"}
          </button>
          {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
          {state.savedAt && !dirty && <p className="text-sm text-forest-600">Đã lưu.</p>}
          {post && post.status === "published" && (
            <a href={postPath(locale, post.slug)} target="_blank" rel="noopener noreferrer" className="block text-sm text-forest-600 hover:underline">
              Xem trên web →
            </a>
          )}
        </section>

        <SeoPanel
          locale={locale}
          title={title}
          slug={slug}
          excerpt={excerpt}
          coverUrl={coverUrl}
          coverAlt={coverAlt}
          body={body}
          {...seo}
          publishedSlug={wasPublished ? post?.slug : undefined}
          coverWidth={coverSize?.url === coverUrl ? coverSize.width : null}
          siblings={siblings}
          otherPages={otherPages}
          knownPaths={knownPaths}
          onChange={(patch) => {
            setSeo((prev) => ({ ...prev, ...patch }));
            setDirty(true);
          }}
          onFix={(fix) => {
            if (fix.field === "slug") {
              setSlug(fix.value);
              setSlugTouched(true);
            } else setSeo((prev) => ({ ...prev, metaDescription: fix.value }));
            setDirty(true);
          }}
        />

        <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-black/5">
          <label className="block text-sm">
            <span className="text-gray-600">Đường dẫn</span>
            <div className="mt-1 flex items-center rounded-lg border border-gray-300 text-sm">
              <span className="pl-3 text-gray-400">{postPath(locale, "")}</span>
              <input
                name="slug"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTouched(true);
                }}
                onBlur={() => setSlug(slugify(slug))}
                className="min-w-0 flex-1 rounded-r-lg px-1 py-2 focus:outline-none"
              />
            </div>
            {wasPublished && slug !== post?.slug && (
              <span className="mt-1 block text-xs text-amber-800">Link cũ sẽ tự chuyển sang link mới, nhưng chỉ nên đổi khi thật cần: Google mất vài tuần để cập nhật.</span>
            )}
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Mô tả ngắn (hiện ở danh sách tin)</span>
            <textarea name="excerpt" rows={4} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className={field} />
            <span className={`block text-right text-xs ${excerpt.length > 160 ? "text-amber-700" : "text-gray-400"}`}>{excerpt.length}/160</span>
          </label>
        </section>

        <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-black/5">
          <p className="text-sm text-gray-600">Ảnh bìa</p>
          {coverUrl ? (
            <div className="space-y-2">
              <Image
                src={coverUrl}
                alt=""
                width={600}
                height={315}
                className="aspect-[1200/630] w-full rounded-lg object-cover"
                // The rendered copy is resized; read the original's width for the SEO check.
                onLoad={() => {
                  const probe = new window.Image();
                  probe.onload = () => setCoverSize({ url: coverUrl, width: probe.naturalWidth });
                  probe.src = coverUrl;
                }}
              />
              <button type="button" onClick={() => setCoverUrl("")} className="text-sm text-red-700 hover:underline">
                Bỏ ảnh
              </button>
            </div>
          ) : null}
          <label className="block cursor-pointer rounded-lg border border-dashed border-gray-300 px-3 py-4 text-center text-sm text-gray-600 hover:bg-gray-50">
            {uploading ? "Đang tải lên…" : coverUrl ? "Đổi ảnh bìa" : "Chọn ảnh bìa"}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                const url = await upload(file);
                if (url) {
                  setCoverUrl(url);
                  setDirty(true);
                }
              }}
            />
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Mô tả ảnh (alt)</span>
            <input name="coverAlt" value={coverAlt} onChange={(e) => setCoverAlt(e.target.value)} className={field} />
          </label>
        </section>
      </div>
    </form>
  );
}

function Toolbar({ editor, onImage, onLink }: { editor: Editor | null; onImage: (file: File) => Promise<string | null>; onLink: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            link: e.isActive("link"),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            quote: e.isActive("blockquote"),
            image: e.isActive("image"),
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
          }
        : null,
  });
  if (!editor || !s) return <div className="h-11 border-b border-gray-200" />;
  const chain = () => editor.chain().focus();

  const editAlt = () => {
    const current = (editor.getAttributes("image").alt as string | undefined) ?? "";
    const alt = window.prompt("Mô tả ảnh (alt): ảnh này cho thấy gì?", current);
    if (alt !== null) chain().updateAttributes("image", { alt: alt.trim() }).run();
  };

  const buttons = [
    { label: "Tiêu đề lớn", icon: Heading2, active: s.h2, run: () => chain().toggleHeading({ level: 2 }).run() },
    { label: "Tiêu đề nhỏ", icon: Heading3, active: s.h3, run: () => chain().toggleHeading({ level: 3 }).run() },
    { label: "In đậm", icon: Bold, active: s.bold, run: () => chain().toggleBold().run() },
    { label: "In nghiêng", icon: Italic, active: s.italic, run: () => chain().toggleItalic().run() },
    { label: "Chèn link", icon: Link2, active: s.link, run: onLink },
    { label: "Danh sách chấm", icon: List, active: s.bullet, run: () => chain().toggleBulletList().run() },
    { label: "Danh sách số", icon: ListOrdered, active: s.ordered, run: () => chain().toggleOrderedList().run() },
    { label: "Trích dẫn", icon: Quote, active: s.quote, run: () => chain().toggleBlockquote().run() },
    { label: "Đường kẻ ngang", icon: Minus, active: false, run: () => chain().setHorizontalRule().run() },
    { label: "Chèn ảnh", icon: ImagePlus, active: false, run: () => fileRef.current?.click() },
    ...(s.image ? [{ label: "Sửa mô tả ảnh", icon: Captions, active: false, run: editAlt }] : []),
  ];

  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-gray-200 bg-white px-2 py-1.5">
      {buttons.map(({ label, icon: Icon, active, run }) => (
        <button
          key={label}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={active}
          // Keep focus (and the cursor) in the editor.
          onMouseDown={(e) => e.preventDefault()}
          onClick={run}
          className={`rounded-md p-2 ${active ? "bg-forest-50 text-forest-700" : "text-gray-600 hover:bg-gray-100"}`}
        >
          <Icon className="size-4" aria-hidden="true" />
        </button>
      ))}
      <span className="mx-1 h-5 w-px bg-gray-200" />
      <button type="button" title="Hoàn tác" aria-label="Hoàn tác" disabled={!s.canUndo} onMouseDown={(e) => e.preventDefault()} onClick={() => chain().undo().run()} className="rounded-md p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-30">
        <Undo2 className="size-4" aria-hidden="true" />
      </button>
      <button type="button" title="Làm lại" aria-label="Làm lại" disabled={!s.canRedo} onMouseDown={(e) => e.preventDefault()} onClick={() => chain().redo().run()} className="rounded-md p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-30">
        <Redo2 className="size-4" aria-hidden="true" />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          const url = await onImage(file);
          if (!url) return;
          const alt = window.prompt("Mô tả ảnh (alt), giúp SEO:", "") ?? "";
          chain().setImage({ src: url, alt }).run();
        }}
      />
    </div>
  );
}
