"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, ChevronDown, XCircle } from "lucide-react";
import { analyzeSeo, effectiveDescription, effectiveTitle, TITLE_SUFFIX, type SeoInput } from "./analyze";

const field = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-forest-500 focus:outline-none";

const icon = {
  good: <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-label="Đạt" />,
  warn: <AlertCircle className="size-4 shrink-0 text-amber-600" aria-label="Nên sửa" />,
  bad: <XCircle className="size-4 shrink-0 text-red-600" aria-label="Chưa đạt" />,
};

type Props = SeoInput & {
  noindex: boolean;
  onChange: (patch: Partial<Pick<SeoInput, "seoTitle" | "metaDescription" | "focusKeyword"> & { noindex: boolean }>) => void;
};

/**
 * Focus keyword, SEO title and description, a Google result preview and the
 * live checklist. The inputs carry `name`s so the surrounding form posts them.
 */
export function SeoPanel(props: Props) {
  const report = analyzeSeo(props);
  const [open, setOpen] = useState(true);
  const title = effectiveTitle(props);
  const description = effectiveDescription(props);
  const tone = report.score >= 80 ? "bg-emerald-600" : report.score >= 50 ? "bg-amber-500" : "bg-red-600";
  const order = { bad: 0, warn: 1, good: 2 };
  const checks = [...report.checks].sort((a, b) => order[a.status] - order[b.status]);
  const readMinutes = Math.max(1, Math.round(report.facts.words / 220));

  return (
    <section className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-black/5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">SEO</h2>
        <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold text-white ${tone}`} title="Điểm theo danh sách kiểm tra bên dưới">
          {report.score}/100
        </span>
      </div>

      <label className="block text-sm">
        <span className="text-gray-600">Từ khóa chính</span>
        <input
          name="focusKeyword"
          value={props.focusKeyword}
          onChange={(e) => props.onChange({ focusKeyword: e.target.value })}
          placeholder="VD: thuê xe đi Buôn Đôn"
          maxLength={80}
          className={field}
        />
      </label>

      <label className="block text-sm">
        <span className="text-gray-600">Tiêu đề SEO (thẻ title)</span>
        <input
          name="seoTitle"
          value={props.seoTitle}
          onChange={(e) => props.onChange({ seoTitle: e.target.value })}
          placeholder={`${props.title || "Tiêu đề bài"}${TITLE_SUFFIX}`}
          maxLength={120}
          className={field}
        />
        <span className={`mt-1 block text-xs ${title.length > 60 ? "text-amber-700" : "text-gray-500"}`}>
          {title.length}/60 · để trống = tiêu đề bài + tên thương hiệu
        </span>
      </label>

      <label className="block text-sm">
        <span className="text-gray-600">Mô tả SEO (meta description)</span>
        <textarea
          name="metaDescription"
          rows={3}
          value={props.metaDescription}
          onChange={(e) => props.onChange({ metaDescription: e.target.value })}
          placeholder={props.excerpt || "Câu tóm tắt hiện dưới tiêu đề trên Google"}
          maxLength={300}
          className={field}
        />
        <span className={`mt-1 block text-xs ${description.length > 160 || (description.length > 0 && description.length < 120) ? "text-amber-700" : "text-gray-500"}`}>
          {description.length}/160 · để trống = dùng mô tả ngắn
        </span>
      </label>

      <div>
        <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-gray-500">Xem trước trên Google</p>
        <div className="rounded-lg border border-gray-200 p-3">
          <p className="truncate text-xs text-gray-600">dvdldaiduong.com › tin-tuc › {props.slug || "duong-dan"}</p>
          <p className="mt-0.5 line-clamp-2 text-[17px] leading-snug text-[#1a0dab]">{title.length > 62 ? `${title.slice(0, 60)}…` : title}</p>
          <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-gray-700">
            {description ? (description.length > 162 ? `${description.slice(0, 158)}…` : description) : <span className="italic text-gray-400">Chưa có mô tả</span>}
          </p>
        </div>
      </div>

      <div>
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-sm font-medium text-gray-700">
          Kiểm tra ({checks.filter((c) => c.status === "good").length}/{checks.length} đạt)
          <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        {open && (
          <ul className="mt-2 space-y-2">
            {checks.map((c) => (
              <li key={c.id} className="flex gap-2 text-sm">
                {icon[c.status]}
                <span>
                  <span className="text-gray-800">{c.label}</span>
                  {c.detail && c.status !== "good" && <span className="block text-xs text-gray-500">{c.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-gray-500">Khoảng {readMinutes} phút đọc.</p>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="noindex"
          checked={props.noindex}
          onChange={(e) => props.onChange({ noindex: e.target.checked })}
          className="mt-0.5 size-4 accent-[#0a3c23]"
        />
        <span>
          Ẩn khỏi Google
          <span className="block text-xs text-gray-500">Bài vẫn đọc được qua link, nhưng không vào sitemap và Google không đưa lên kết quả tìm kiếm.</span>
        </span>
      </label>
    </section>
  );
}
