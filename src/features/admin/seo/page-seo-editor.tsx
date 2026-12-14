"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, LoaderCircle, XCircle } from "lucide-react";
import type { PageKind } from "@/db/schema";
import { analyzeDoc, DESC_MAX_CHARS, GROUP_LABEL, TITLE_MAX_PX, estimateWidth, type CheckGroup, type SeoSibling } from "./analyze";
import { pageDocFrom, type PageData } from "./page-audit";
import { PAGE_KIND_HINT, PAGE_KIND_LABEL } from "./page-kinds";

const field = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-forest-500 focus:outline-none";
const icon = {
  good: <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-label="Đạt" />,
  warn: <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-label="Nên sửa" />,
  bad: <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" aria-label="Chưa đạt" />,
};
const order = { bad: 0, warn: 1, good: 2 };

type Props = {
  path: string;
  /** The page as last crawled; null when it couldn't be read. */
  data: PageData | null;
  siblings: SeoSibling[];
  knownPaths: string[];
  initial: { kind: PageKind; focusKeyword: string; seoTitle: string; metaDescription: string };
  suggested: { title: string; description: string };
  /** Just saved: confirm it next to the button. */
  saved?: boolean;
  action: (form: FormData) => Promise<void>;
};

/**
 * A coded page's SEO settings with the same live checklist as the post
 * editor: the score here is the score on /admin/seo once saved.
 */
export function PageSeoEditor({ path, data, siblings, knownPaths, initial, suggested, saved = false, action }: Props) {
  const [s, setS] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const set = (patch: Partial<typeof s>) => {
    setS((v) => ({ ...v, ...patch }));
    setDirty(true);
  };
  const report = data ? analyzeDoc(pageDocFrom(data, s, siblings, knownPaths)) : null;
  const title = s.seoTitle.trim() || data?.title || "";
  const description = s.metaDescription.trim() || data?.description || "";
  const titleOver = estimateWidth(title, "title") > TITLE_MAX_PX;
  const tone = !report ? "bg-gray-400" : report.score >= 80 ? "bg-emerald-600" : report.score >= 50 ? "bg-amber-500" : "bg-red-600";
  const groups = report
    ? (Object.keys(GROUP_LABEL) as CheckGroup[])
        .map((g) => ({ g, checks: report.checks.filter((c) => c.group === g).sort((a, b) => order[a.status] - order[b.status]) }))
        .filter((x) => x.checks.length)
    : [];

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <form action={action} className="space-y-5 rounded-xl bg-white p-5 ring-1 ring-black/5">
        <input type="hidden" name="path" value={path} />

        <fieldset>
          <legend className="text-sm text-gray-600">Loại trang</legend>
          <div className="mt-1.5 space-y-2">
            {(Object.keys(PAGE_KIND_LABEL) as PageKind[]).map((k) => (
              <label key={k} className={`flex cursor-pointer gap-3 rounded-lg p-3 ring-1 ${s.kind === k ? "bg-forest-50 ring-forest-500" : "ring-gray-200"}`}>
                <input type="radio" name="kind" value={k} checked={s.kind === k} onChange={() => set({ kind: k })} className="mt-1" />
                <span className="text-sm">
                  <span className="font-medium">{PAGE_KIND_LABEL[k]}</span>
                  <span className="block text-gray-600">{PAGE_KIND_HINT[k]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {s.kind !== "legal" && (
          <label className="block text-sm">
            <span className="text-gray-600">Từ khóa chính{s.kind === "utility" ? " (không bắt buộc)" : ""}</span>
            <input name="focusKeyword" value={s.focusKeyword} onChange={(e) => set({ focusKeyword: e.target.value })} maxLength={200} placeholder="VD: thuê xe 7 chỗ Buôn Ma Thuột" className={field} />
            <span className="mt-1 block text-xs text-gray-500">Cụm từ khách gõ trên Google. Từ khóa phụ viết sau dấu phẩy.</span>
          </label>
        )}
        {s.kind === "legal" && <input type="hidden" name="focusKeyword" value={s.focusKeyword} />}

        <label className="block text-sm">
          <span className="text-gray-600">Tiêu đề SEO (thẻ title)</span>
          <input name="seoTitle" value={s.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} maxLength={120} placeholder={data?.title ?? ""} className={field} />
          <span className={`mt-1 block text-xs ${titleOver ? "text-amber-700" : "text-gray-500"}`}>
            {title.length} ký tự{titleOver ? " · bị cắt trên Google" : ""} · để trống = giữ tiêu đề đang viết trong code (chữ mờ trong ô)
          </span>
          {suggested.title && suggested.title !== s.seoTitle && (
            <Suggestion text={suggested.title} onUse={() => set({ seoTitle: suggested.title })} />
          )}
        </label>

        <label className="block text-sm">
          <span className="text-gray-600">Mô tả SEO (meta description)</span>
          <textarea name="metaDescription" rows={3} value={s.metaDescription} onChange={(e) => set({ metaDescription: e.target.value })} maxLength={300} placeholder={data?.description ?? ""} className={field} />
          <span className={`mt-1 block text-xs ${description.length > DESC_MAX_CHARS || (description.length > 0 && description.length < 120) ? "text-amber-700" : "text-gray-500"}`}>
            {description.length}/160 ký tự · để trống = giữ mô tả đang viết trong code
          </span>
          {suggested.description && suggested.description !== s.metaDescription && (
            <Suggestion text={suggested.description} onUse={() => set({ metaDescription: suggested.description })} />
          )}
        </label>

        <SaveRow saved={saved && !dirty} dirty={dirty} />
      </form>

      <section className="space-y-4 self-start rounded-xl bg-white p-4 ring-1 ring-black/5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">SEO</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold text-white ${tone}`}>{report ? `${report.score}/100` : "—"}</span>
        </div>
        {!report && <p className="text-sm text-gray-600">Chưa đọc được trang này lần chấm gần nhất. Bấm &ldquo;Chấm lại&rdquo; ở trang SEO các trang rồi quay lại.</p>}
        {groups.map(({ g, checks }) => (
          <div key={g}>
            <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">{GROUP_LABEL[g]}</h3>
            <ul className="space-y-1.5 text-sm">
              {checks.map((c) => (
                <li key={c.id} className="flex items-start gap-2">
                  {icon[c.status]}
                  <span>
                    <span className="text-gray-900">{c.label}</span>
                    {c.weight === 0 && g !== "tech" && <span className="text-gray-500"> · không tính điểm</span>}
                    {c.detail && c.status !== "good" && <span className="block text-gray-600">{c.detail}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}

function Suggestion({ text, onUse }: { text: string; onUse: () => void }) {
  return (
    <span className="mt-2 flex items-start gap-2 rounded-lg bg-sky-50 p-2.5 text-xs text-sky-900">
      <span className="flex-1">
        <span className="font-medium">Gợi ý: </span>
        {text}
      </span>
      <button type="button" onClick={onUse} className="shrink-0 rounded-md bg-white px-2 py-1 font-medium text-sky-900 ring-1 ring-sky-200 hover:bg-sky-100">
        Dùng gợi ý
      </button>
    </span>
  );
}

function SaveRow({ saved, dirty }: { saved: boolean; dirty: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-lg bg-forest-500 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-600 disabled:opacity-60"
      >
        {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
        {pending ? "Đang lưu…" : "Lưu"}
      </button>
      <span className="text-xs" role="status">
        {pending ? (
          <span className="text-gray-500">Đang lưu, chờ vài giây…</span>
        ) : saved ? (
          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Đã lưu. Trang trên web đã dùng tiêu đề và mô tả mới.
          </span>
        ) : dirty ? (
          <span className="font-medium text-amber-700">Có thay đổi chưa lưu.</span>
        ) : (
          <span className="text-gray-500">Tiêu đề và mô tả mới lên trang ngay sau khi lưu.</span>
        )}
      </span>
    </div>
  );
}
