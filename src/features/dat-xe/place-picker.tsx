"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Map as MapIcon, MapPin, Search, X } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/types";
import type { Locale } from "@/lib/i18n/config";

export type PickedPlace = { name: string; lat: number; lng: number; stay?: number };
export type PlaceGroup = { label: string; places: (PickedPlace & { id: string })[] };

type Props = {
  dict: Dictionary["booking"]["route"];
  locale: Locale;
  /** Null when closed. */
  title: string | null;
  groups: PlaceGroup[];
  /** Places already on the route, shown ticked. */
  chosen: { lat: number; lng: number }[];
  onPick: (place: PickedPlace) => void;
  onPickOnMap: () => void;
  onClose: () => void;
};

/**
 * Where a place gets chosen: search plus the quick picks that fit the slot.
 * A bottom sheet on phones, a centred dialog on wider screens. Native <dialog>
 * gives focus trapping, Escape and the inert page for free.
 */
export default function PlacePicker({ dict, locale, title, groups, chosen, onPick, onPickOnMap, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<
    { state: "idle" } | { state: "loading" } | { state: "error" } | { state: "done"; results: PickedPlace[] }
  >({ state: "idle" });
  const open = title !== null;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      setQuery("");
      setSearch({ state: "idle" });
      // Phones: don't pop the keyboard over the quick picks; focus the sheet instead.
      if (window.matchMedia("(min-width: 640px)").matches) input.current?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  const runSearch = async () => {
    const q = query.trim();
    if (q.length < 2) return;
    setSearch({ state: "loading" });
    try {
      const res = await fetch(`/api/booking/geocode?q=${encodeURIComponent(q)}&lang=${locale}`);
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { places: PickedPlace[] };
      setSearch({ state: "done", results: data.places });
    } catch {
      setSearch({ state: "error" });
    }
  };

  const isChosen = (p: { lat: number; lng: number }) => chosen.some((c) => c.lat === p.lat && c.lng === p.lng);

  return (
    <dialog
      ref={ref}
      aria-labelledby="picker-title"
      onClose={onClose}
      onCancel={onClose}
      // A click on the backdrop lands on the <dialog> element itself.
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-white p-0 text-gray-900 shadow-2xl backdrop:bg-forest-950/50 sm:m-auto sm:max-h-[80vh] sm:max-w-lg sm:rounded-3xl open:flex open:flex-col"
    >
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 pt-4 pb-3">
        <span aria-hidden="true" className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-gray-300 sm:hidden" />
        <h2 id="picker-title" className="text-xl font-bold text-forest-500">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={dict.picker.close}
          className="flex size-11 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100"
        >
          <X size={22} aria-hidden="true" />
        </button>
      </div>

      <div className="overflow-y-auto overscroll-contain px-5 pb-6 pt-4">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="flex gap-2"
        >
          <label htmlFor="picker-q" className="sr-only">
            {dict.searchLabel}
          </label>
          <input
            ref={input}
            id="picker-q"
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.searchPlaceholder}
            className="min-h-12 w-full rounded-xl border border-gray-300 bg-white px-4 text-[17px] placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-forest-400"
          />
          <button
            type="submit"
            disabled={search.state === "loading"}
            aria-label={dict.search}
            className="flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl bg-forest-500 text-white disabled:opacity-60"
          >
            {search.state === "loading" ? (
              <Loader2 size={20} className="animate-spin" aria-hidden="true" />
            ) : (
              <Search size={20} aria-hidden="true" />
            )}
          </button>
        </form>

        <div aria-live="polite">
          {search.state === "error" && <p className="mt-3 text-[15px] text-red-700">{dict.searchError}</p>}
          {search.state === "done" && search.results.length === 0 && (
            <p className="mt-3 text-[15px] text-gray-700">{dict.noResults}</p>
          )}
          {search.state === "done" && search.results.length > 0 && (
            <ul className="mt-3 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
              {search.results.map((r, i) => (
                <li key={`${r.lat},${r.lng},${i}`}>
                  <button
                    type="button"
                    onClick={() => onPick(r)}
                    className="flex min-h-12 w-full items-start gap-3 px-4 py-3 text-left text-[15px] hover:bg-forest-50"
                  >
                    <MapPin size={18} className="mt-0.5 shrink-0 text-forest-400" aria-hidden="true" />
                    {r.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={onPickOnMap}
          className="mt-3 flex min-h-12 w-full items-center gap-3 rounded-xl border border-dashed border-forest-200 px-4 text-left text-[15px] font-semibold text-forest-500 hover:bg-forest-50"
        >
          <MapIcon size={18} aria-hidden="true" /> {dict.picker.onMap}
        </button>

        {groups.map((g) => (
          <section key={g.label} className="mt-5">
            <h3 className="mb-1 text-sm font-bold uppercase tracking-wide text-gray-600">{g.label}</h3>
            <ul className="divide-y divide-gray-100">
              {g.places.map((p) => {
                const ticked = isChosen(p);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => onPick(p)}
                      aria-pressed={ticked}
                      className="flex min-h-12 w-full items-center gap-3 py-2.5 text-left text-[17px] hover:text-forest-500"
                    >
                      <MapPin
                        size={18}
                        className={`shrink-0 ${ticked ? "text-forest-500" : "text-gray-400"}`}
                        aria-hidden="true"
                      />
                      <span className={`flex-1 ${ticked ? "font-semibold text-forest-500" : ""}`}>{p.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </dialog>
  );
}
