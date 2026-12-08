"use client";

import { useState } from "react";
import { BedDouble, Camera, Loader2, Plus, UtensilsCrossed, X } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/types";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/format";
import { interpolate } from "@/lib/i18n/interpolate";

export type NearbyKind = "food" | "hotel" | "sight";
export type NearbyPlace = { name: string; lat: number; lng: number; address: string; km: number };

/** Default minutes at a place added from a suggestion. A hotel is usually a day's last stop. */
export const NEARBY_STAY: Record<NearbyKind, number> = { food: 60, hotel: 0, sight: 60 };

type Props = {
  dict: Dictionary["booking"]["route"]["nearby"];
  locale: Locale;
  at: { lat: number; lng: number };
  onAdd: (place: NearbyPlace, kind: NearbyKind) => void;
};

/** "Nearby: Food · Hotels · Sights" chips and the list they open, for one stop. */
export default function NearbyPanel({ dict, locale, at, onAdd }: Props) {
  const [open, setOpen] = useState<{ kind: NearbyKind; state: "loading" | "error" | "done"; places: NearbyPlace[] } | null>(
    null,
  );

  const kinds: { kind: NearbyKind; label: string; Icon: typeof UtensilsCrossed }[] = [
    { kind: "food", label: dict.food, Icon: UtensilsCrossed },
    { kind: "hotel", label: dict.hotel, Icon: BedDouble },
    { kind: "sight", label: dict.sight, Icon: Camera },
  ];

  const toggle = async (kind: NearbyKind) => {
    if (open?.kind === kind) {
      setOpen(null);
      return;
    }
    setOpen({ kind, state: "loading", places: [] });
    try {
      const res = await fetch(`/api/booking/nearby?lat=${at.lat}&lng=${at.lng}&kind=${kind}&lang=${locale}`);
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { places: NearbyPlace[] };
      setOpen((cur) => (cur?.kind === kind ? { ...cur, state: "done", places: data.places } : cur));
    } catch {
      setOpen((cur) => (cur?.kind === kind ? { ...cur, state: "error" } : cur));
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-sm text-gray-600">{dict.label}</span>
        {kinds.map(({ kind, label, Icon }) => {
          const active = open?.kind === kind;
          return (
            <button
              key={kind}
              type="button"
              aria-expanded={active}
              onClick={() => toggle(kind)}
              className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 text-sm font-medium ${
                active
                  ? "border-forest-500 bg-forest-500 text-white"
                  : "border-gray-200 text-gray-700 hover:border-forest-200 hover:bg-forest-50"
              }`}
            >
              <Icon size={13} aria-hidden="true" /> {label}
            </button>
          );
        })}
      </div>

      {open && (
        <div className="mt-2 rounded-lg bg-pale-500 p-3" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-gray-700">{kinds.find((k) => k.kind === open.kind)?.label}</p>
            <button
              type="button"
              aria-label={dict.close}
              onClick={() => setOpen(null)}
              className="flex size-8 items-center justify-center rounded-lg text-gray-600 hover:bg-white"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          {open.state === "loading" && (
            <p className="flex items-center gap-2 text-[15px] text-gray-600">
              <Loader2 size={14} className="animate-spin" aria-hidden="true" /> {dict.loading}
            </p>
          )}
          {open.state === "error" && <p className="text-[15px] text-red-700">{dict.error}</p>}
          {open.state === "done" && open.places.length === 0 && <p className="text-[15px] text-gray-600">{dict.empty}</p>}
          {open.state === "done" && open.places.length > 0 && (
            <>
              <ul className="divide-y divide-gray-200">
                {open.places.map((place) => (
                  <li key={`${place.lat},${place.lng}`} className="flex items-center gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium text-gray-900">{place.name}</p>
                      <p className="truncate text-sm text-gray-600">
                        {formatNumber(place.km, locale)} km{place.address ? ` · ${place.address}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={interpolate(dict.add, { name: place.name })}
                      onClick={() => {
                        onAdd(place, open.kind);
                        setOpen(null);
                      }}
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-forest-500 text-lemon-500 hover:bg-forest-600"
                    >
                      <Plus size={18} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-gray-600">{dict.source}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
