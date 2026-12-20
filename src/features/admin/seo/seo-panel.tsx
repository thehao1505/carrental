"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { AlertCircle, CheckCircle2, ChevronDown, XCircle } from "lucide-react";
import {
  analyzeSeo,
  DESC_MAX_CHARS,
  DESC_MAX_PX,
  effectiveDescription,
  effectiveTitle,
  GROUP_LABEL,
  TITLE_MAX_PX,
  TITLE_SUFFIXES,
  type Check,
  type CheckFix,
  type CheckGroup,
  type SeoInput,
} from "./analyze";

const field = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-forest-500 focus:outline-none";

const icon = {
  good: <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-label="Đạt" />,
  warn: <AlertCircle className="size-4 shrink-0 text-amber-600" aria-label="Nên sửa" />,
  bad: <XCircle className="size-4 shrink-0 text-red-600" aria-label="Chưa đạt" />,
};

type Measure = (text: string, kind: "title" | "desc") => number;

/** Width of text as Google draws it (Arial 20px titles, 14px descriptions). */
let measurer: Measure | undefined | null = null;
function getMeasure(): Measure | undefined {
  if (measurer === null) {
    const ctx = document.createElement("canvas").getContext("2d");
    measurer = ctx
      ? (text, kind) => {
          ctx.font = kind === "title" ? "20px Arial, sans-serif" : "14px Arial, sans-serif";
          return ctx.measureText(text).width;
        }
      : undefined;
  }
  return measurer;
}
const noSubscribe = () => () => {};
/** Canvas on the client; the server render (and hydration) uses the estimate. */
const useMeasure = () => useSyncExternalStore(noSubscribe, getMeasure, () => undefined);

/** Cut text at a word so it fits `maxPx`, the way Google adds "…". */
function fit(text: string, maxPx: number, measure: Measure | undefined, kind: "title" | "desc") {
  if (!measure || measure(text, kind) <= maxPx) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(`${text.slice(0, mid)} …`, kind) <= maxPx) lo = mid;
    else hi = mid - 1;
  }
  const cut = text.slice(0, lo);
  const space = cut.lastIndexOf(" ");
  return `${(space > lo * 0.6 ? cut.slice(0, space) : cut).trimEnd()} …`;
}

type Props = SeoInput & {
  noindex: boolean;
  onChange: (patch: Partial<Pick<SeoInput, "seoTitle" | "metaDescription" | "focusKeyword"> & { noindex: boolean }>) => void;
  onFix: (fix: CheckFix) => void;
};

/**
 * Focus keyword, SEO title and description, Google and social previews and the
 * live checklist. The inputs carry `name`s so the surrounding form posts them.
 */
export function SeoPanel(props: Props) {
  const measure = useMeasure();
  const report = analyzeSeo(props);
  const [open, setOpen] = useState(true);
  const [device, setDevice] = useState<"desktop" | "mobile">("mobile");
  const [preview, setPreview] = useState<"google" | "social">("google");
  const title = effectiveTitle(props);
  const description = effectiveDescription(props);
  const tone = report.score >= 80 ? "bg-emerald-600" : report.score >= 50 ? "bg-amber-500" : "bg-red-600";
  const readMinutes = Math.max(1, Math.round(report.facts.words / 220));
  const titleOver = report.titlePx > TITLE_MAX_PX;
  const descOver = description.length > DESC_MAX_CHARS;

  const order = { bad: 0, warn: 1, good: 2 };
  const groups = (Object.keys(GROUP_LABEL) as CheckGroup[])
    .map((g) => ({ g, checks: report.checks.filter((c) => c.group === g).sort((a, b) => order[a.status] - order[b.status]) }))
    .filter((x) => x.checks.length);
  const counts = { bad: 0, warn: 0, good: 0 };
  report.checks.forEach((c) => counts[c.status]++);

  // Mobile results wrap to more lines; desktop cuts to one title line.
  const shownTitle = device === "desktop" ? fit(title, TITLE_MAX_PX, measure, "title") : title;
  const shownDesc = fit(description, device === "desktop" ? DESC_MAX_PX : 720, measure, "desc");
  const host = "dvdldaiduong.com";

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
          placeholder="VD: thuê xe đi Buôn Đôn, xe 7 chỗ Buôn Đôn"
          maxLength={200}
          className={field}
        />
        {report.keywords.length > 0 ? (
          <span className="mt-1.5 flex flex-wrap gap-1">
            {report.keywords.map((k, i) => (
              <span key={k} className={`rounded-full px-2 py-0.5 text-xs ${i === 0 ? "bg-forest-500 text-white" : "bg-gray-100 text-gray-700"}`}>
                {i === 0 ? "Chính: " : "Phụ: "}
                {k}
              </span>
            ))}
          </span>
        ) : (
          <span className="mt-1 block text-xs text-gray-500">Từ khóa phụ (biến thể, từ liên quan) viết sau dấu phẩy.</span>
        )}
      </label>

      <label className="block text-sm">
        <span className="text-gray-600">Tiêu đề SEO (thẻ title)</span>
        <input
          name="seoTitle"
          value={props.seoTitle}
          onChange={(e) => props.onChange({ seoTitle: e.target.value })}
          placeholder={`${props.title || "Tiêu đề bài"}${TITLE_SUFFIXES[props.locale ?? "vi"]}`}
          maxLength={120}
          className={field}
        />
        <Meter value={report.titlePx} max={TITLE_MAX_PX} />
        <span className={`mt-1 block text-xs ${titleOver ? "text-amber-700" : "text-gray-500"}`}>
          {title.length} ký tự{titleOver ? " · bị cắt trên Google" : ""} · để trống = tiêu đề bài + tên thương hiệu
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
        <Meter value={description.length} max={DESC_MAX_CHARS} min={120} />
        <span className={`mt-1 block text-xs ${descOver || (description.length > 0 && description.length < 120) ? "text-amber-700" : "text-gray-500"}`}>
          {description.length}/160 ký tự · để trống = dùng mô tả ngắn
        </span>
      </label>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          <div className="flex rounded-md bg-gray-100 p-0.5" role="tablist" aria-label="Xem trước">
            {(["google", "social"] as const).map((p) => (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={preview === p}
                onClick={() => setPreview(p)}
                className={`whitespace-nowrap rounded px-2 py-1 ${preview === p ? "bg-white font-medium text-gray-900 shadow-sm" : "text-gray-600"}`}
              >
                {p === "google" ? "Google" : "Facebook/Zalo"}
              </button>
            ))}
          </div>
          {preview === "google" && (
            <button
              type="button"
              onClick={() => setDevice((d) => (d === "mobile" ? "desktop" : "mobile"))}
              className="whitespace-nowrap rounded px-1.5 py-1 text-gray-600 hover:bg-gray-100"
              title="Đổi kiểu màn hình"
            >
              {device === "mobile" ? "Điện thoại" : "Máy tính"} ⇄
            </button>
          )}
        </div>

        {preview === "google" ? (
          <div className="rounded-lg border border-gray-200 p-3 font-[Arial,sans-serif]">
            <div className="flex items-center gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gray-100">
                <Image src="/favicon.ico" alt="" width={16} height={16} className="size-4" unoptimized />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-xs text-gray-900">{props.locale === "en" ? "DVDL Dai Duong Ban Me" : "DVDL Đại Dương Ban Mê"}</span>
                <span className="block truncate text-[11px] text-gray-600">
                  https://www.{host} › {props.locale === "en" ? "en › news" : "tin-tuc"} › {props.slug || "duong-dan"}
                </span>
              </span>
            </div>
            <p className={`mt-1.5 text-[#1a0dab] ${device === "desktop" ? "truncate text-[20px] leading-tight" : "line-clamp-2 text-[17px] leading-snug"}`}>{shownTitle}</p>
            <p className={`mt-1 text-[13px] leading-snug text-gray-700 ${device === "mobile" ? "line-clamp-3" : ""}`}>
              {description ? <Bolded text={shownDesc} words={report.keywords} /> : <span className="italic text-gray-400">Chưa có mô tả: Google sẽ tự lấy một đoạn trong bài</span>}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-[#f0f2f5]">
            {props.coverUrl ? (
              <Image src={props.coverUrl} alt="" width={600} height={315} className="aspect-[1200/630] w-full object-cover" />
            ) : (
              <div className="flex aspect-[1200/630] items-center justify-center bg-gray-200 text-xs text-gray-500">Ảnh mặc định của web</div>
            )}
            <div className="px-3 py-2">
              <p className="text-[11px] uppercase text-gray-500">{host}</p>
              <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-gray-900">{props.seoTitle.trim() || props.title || "Tiêu đề bài"}</p>
              <p className="line-clamp-1 text-[13px] text-gray-600">{description}</p>
            </div>
          </div>
        )}
      </div>

      <div>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between text-sm font-medium text-gray-700">
          <span>
            Kiểm tra{" "}
            <span className="font-normal text-gray-500">
              ({counts.bad ? `${counts.bad} lỗi · ` : ""}
              {counts.warn ? `${counts.warn} nên sửa · ` : ""}
              {counts.good} đạt)
            </span>
          </span>
          <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        {open && (
          <div className="mt-2 space-y-3">
            {groups.map(({ g, checks }) => (
              <div key={g}>
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">{GROUP_LABEL[g]}</p>
                <ul className="space-y-2">
                  {checks.map((c) => (
                    <CheckRow key={c.id} check={c} onFix={props.onFix} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        <p className="mt-3 text-xs text-gray-500">
          Khoảng {readMinutes} phút đọc · {report.facts.headings.filter((h) => h.level === 2).length >= 3 ? "trang bài có mục lục" : "chưa đủ 3 mục để hiện mục lục"}.
        </p>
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

function CheckRow({ check: c, onFix }: { check: Check; onFix: (fix: CheckFix) => void }) {
  return (
    <li className="flex gap-2 text-sm">
      {icon[c.status]}
      <span className="min-w-0">
        <span className="text-gray-800">{c.label}</span>
        {c.detail && c.status !== "good" && <span className="block text-xs text-gray-500">{c.detail}</span>}
        {c.fix && (
          <button type="button" onClick={() => onFix(c.fix!)} className="mt-0.5 text-xs font-medium text-forest-600 hover:underline">
            {c.fix.label}
          </button>
        )}
      </span>
    </li>
  );
}

/** A thin bar: green while the text fits, amber when short, red past the cut. */
function Meter({ value, max, min = 0 }: { value: number; max: number; min?: number }) {
  const pct = Math.min(100, (value / max) * 100);
  const color = value > max ? "bg-red-500" : value < min ? "bg-amber-400" : "bg-emerald-500";
  return (
    <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
      <span className={`block h-full ${color}`} style={{ width: `${pct}%` }} />
    </span>
  );
}

/** Google bolds the searched words in the snippet. */
function Bolded({ text, words }: { text: string; words: string[] }) {
  const terms = words.filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${terms.join("|")})`, "giu"));
  return (
    <>
      {parts.map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p))}
    </>
  );
}
