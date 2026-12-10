"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type LinkTarget = { label: string; href: string; group: "Dịch vụ" | "Bài viết" };

type Props = {
  open: boolean;
  initialHref: string;
  targets: LinkTarget[];
  onClose: () => void;
  onSubmit: (href: string | null) => void;
};

/**
 * Link chooser for the post editor: paste any URL, or pick a page on this site
 * from the list (service pages and other posts) so internal links are one
 * click and never mistyped.
 */
export function LinkDialog({ open, initialHref, targets, onClose, onSubmit }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [href, setHref] = useState(initialHref);
  const [q, setQ] = useState("");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setHref(initialHref);
      setQ("");
      d.showModal();
    } else if (!open && d.open) d.close();
  }, [open, initialHref]);

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? targets.filter((t) => t.label.toLowerCase().includes(n) || t.href.includes(n)) : targets;
  }, [q, targets]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl p-0 shadow-xl backdrop:bg-black/40"
    >
      <div className="space-y-3 p-5">
        <h2 className="font-semibold">Chèn link</h2>
        <label className="block text-sm">
          <span className="text-gray-600">Đường link</span>
          <input
            autoFocus
            value={href}
            onChange={(e) => setHref(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onSubmit(href.trim() || null);
              }
            }}
            placeholder="https://… hoặc chọn trang bên dưới"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </label>
        <div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm trang trên web của mình…"
            className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm"
          />
          <ul className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-gray-100">
            {filtered.map((t) => (
              <li key={t.href}>
                <button
                  type="button"
                  onClick={() => setHref(t.href)}
                  className={`flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-gray-50 ${href === t.href ? "bg-forest-50" : ""}`}
                >
                  <span className="min-w-0 truncate">{t.label}</span>
                  <span className="shrink-0 text-xs text-gray-400">{t.group}</span>
                </button>
              </li>
            ))}
            {filtered.length === 0 && <li className="px-3 py-3 text-sm text-gray-500">Không tìm thấy.</li>}
          </ul>
        </div>
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {initialHref && (
            <button type="button" onClick={() => onSubmit(null)} className="mr-auto text-sm text-red-700 hover:underline">
              Bỏ link
            </button>
          )}
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-1.5 text-sm ring-1 ring-black/10">
            Hủy
          </button>
          <button type="button" onClick={() => onSubmit(href.trim() || null)} className="rounded-lg bg-forest-500 px-3 py-1.5 text-sm font-medium text-white">
            Chèn link
          </button>
        </div>
      </div>
    </dialog>
  );
}
