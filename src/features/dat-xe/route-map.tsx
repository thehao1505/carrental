"use client";

import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapPoint = { id: string; name: string; lat: number; lng: number };

type Props = {
  points: MapPoint[];
  /** Road line from the router, as [lat, lng]. */
  line: [number, number][] | null;
  roundTrip: boolean;
  onPick: (lat: number, lng: number) => void;
  label: string;
  /**
   * Collapsed: a small preview that doesn't trap page scrolling on phones.
   * Expanded: full height, pannable and zoomable.
   */
  expanded: boolean;
  /** Crosshair cursor while the visitor is choosing a point on the map. */
  picking: boolean;
};

/** Buôn Ma Thuột city centre. */
const CENTRE: [number, number] = [12.6676, 108.0378];

/**
 * Leaflet map with OpenStreetMap tiles. Leaflet touches `window` on import,
 * so it is loaded inside an effect rather than at module level.
 */
export default function RouteMap({ points, line, roundTrip, onPick, label, expanded, picking }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const L = useRef<typeof Leaflet | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);
  const pick = useRef(onPick);
  // Bumped once Leaflet has loaded, so the drawing effect runs then.
  const [ready, setReady] = useState(0);

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((mod) => {
      if (cancelled || !el.current || map.current) return;
      const lib = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as typeof Leaflet);
      L.current = lib;
      const m = lib.map(el.current, { zoomControl: true, scrollWheelZoom: false }).setView(CENTRE, 10);
      lib
        .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        })
        .addTo(m);
      m.on("click", (e: Leaflet.LeafletMouseEvent) => pick.current(e.latlng.lat, e.latlng.lng));
      layer.current = lib.layerGroup().addTo(m);
      map.current = m;
      setReady((n) => n + 1);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const lib = L.current;
    const m = map.current;
    const group = layer.current;
    if (!lib || !m || !group) return;
    group.clearLayers();

    points.forEach((p, i) => {
      const first = i === 0;
      const icon = lib.divIcon({
        className: "",
        html: `<span style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;border:2px solid #fff;box-shadow:0 2px 6px rgb(0 0 0/.35);font:700 13px/1 system-ui,sans-serif;background:${first ? "#0a3c23" : "#e6ff55"};color:${first ? "#e6ff55" : "#0a3c23"}">${first ? "A" : i}</span>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });
      lib.marker([p.lat, p.lng], { icon, title: p.name, keyboard: false }).addTo(group);
    });

    const path: [number, number][] =
      line ?? (points.length > 1 ? [...points, ...(roundTrip ? [points[0]] : [])].map((p) => [p.lat, p.lng]) : []);
    if (path.length > 1) {
      lib
        .polyline(path, { color: "#0a3c23", weight: 5, opacity: 0.85, dashArray: line ? undefined : "6 8" })
        .addTo(group);
    }

    const bounds = path.length > 1 ? path : points.map((p) => [p.lat, p.lng] as [number, number]);
    if (bounds.length > 1) m.fitBounds(lib.latLngBounds(bounds), { padding: [36, 36], maxZoom: 14 });
    else if (bounds.length === 1) m.setView(bounds[0], 13);
  }, [points, line, roundTrip, ready]);

  // Height changes need Leaflet to re-measure; interaction follows the size.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const handlers = [m.dragging, m.touchZoom, m.doubleClickZoom, m.boxZoom, m.keyboard];
    handlers.forEach((h) => (expanded ? h.enable() : h.disable()));
    const t = setTimeout(() => m.invalidateSize(), 220);
    return () => clearTimeout(t);
  }, [expanded, ready]);

  return (
    <div
      ref={el}
      role={expanded ? "application" : "img"}
      aria-label={label}
      className={`relative isolate w-full overflow-hidden rounded-2xl bg-forest-50 transition-[height] duration-200 ease-out [&_.leaflet-container]:font-sans ${
        expanded ? "h-[380px] md:h-[460px]" : "h-[170px]"
      } ${picking ? "ring-4 ring-lemon-500 [&_.leaflet-container]:cursor-crosshair" : ""} ${
        expanded ? "" : "[&_.leaflet-control-zoom]:hidden"
      }`}
    />
  );
}
