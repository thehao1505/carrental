"use client";

import { useRef, useState } from "react";
import type { SeriesPoint } from "./traffic";

const fmt = (n: number) => n.toLocaleString("vi-VN");
const GREEN = "#339e66";
const PREV = "#9ca3af";

/** A round axis top just above the largest value. */
function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * p >= v / 4)! * p;
  return Math.ceil(v / step) * step;
}

/**
 * Visits over the period as a line with a soft area under it, and the period
 * before as a dashed grey line to compare against. Hover, or drag a finger
 * across it, for a crosshair and the numbers of that column.
 */
export function TrendChart({ points, prevLabel, lastOpen = false }: {
  points: SeriesPoint[];
  prevLabel: string;
  /** The last column is still running (today, this hour): drawn dashed. */
  lastOpen?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const hasPrev = points.some((p) => p.prev !== null);
  const max = niceMax(Math.max(...points.map((p) => Math.max(p.value, p.prev ?? 0)), 0));
  const n = points.length;
  const x = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const y = (v: number) => 100 - (v / max) * 100;
  const line = (get: (p: SeriesPoint) => number | null) =>
    points.flatMap((p, i) => (get(p) === null ? [] : [`${i === 0 ? "M" : "L"}${x(i) * 10},${y(get(p)!) * 1.8}`])).join(" ");
  const cur = line((p) => p.value);
  // The running column would read as a sudden drop; draw the step into it dashed.
  const closed = lastOpen && n > 1 ? cur.split(" ").slice(0, -1).join(" ") : cur;
  const open = lastOpen && n > 1 ? `M${x(n - 2) * 10},${y(points[n - 2].value) * 1.8} L${x(n - 1) * 10},${y(points[n - 1].value) * 1.8}` : null;
  const area = `${cur} L${x(n - 1) * 10},180 L${x(0) * 10},180 Z`;
  const every = Math.max(1, Math.ceil(n / 7));
  const pick = (clientX: number) => {
    const r = plot.current?.getBoundingClientRect();
    if (!r) return;
    setActive(Math.min(n - 1, Math.max(0, Math.round(((clientX - r.left) / r.width) * (n - 1)))));
  };
  const a = active === null ? null : points[active];

  return (
    <figure>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded" style={{ background: GREEN }} aria-hidden="true" /> Kỳ này
        </span>
        {hasPrev && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed" style={{ borderColor: PREV }} aria-hidden="true" /> {prevLabel}
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <div className="relative h-44 w-7 shrink-0 text-right text-[11px] tabular-nums text-gray-400" aria-hidden="true">
          {[max, max / 2, 0].map((t, i) => (
            <span key={i} className="absolute right-0 -translate-y-1/2" style={{ top: `${i * 50}%` }}>
              {fmt(t)}
            </span>
          ))}
        </div>
        <div
          ref={plot}
          className="relative h-44 flex-1 touch-pan-y"
          onPointerMove={(e) => pick(e.clientX)}
          onPointerDown={(e) => pick(e.clientX)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        >
          {[0, 50, 100].map((t) => (
            <div key={t} aria-hidden="true" className="absolute inset-x-0 border-t border-gray-100" style={{ top: `${t}%` }} />
          ))}
          <svg viewBox="0 0 1000 180" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={GREEN} stopOpacity="0.28" />
                <stop offset="100%" stopColor={GREEN} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {hasPrev && (
              <path d={line((p) => p.prev)} fill="none" stroke={PREV} strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            )}
            <path d={area} fill="url(#trend-fill)" />
            <path d={closed} fill="none" stroke={GREEN} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
            {open && <path d={open} fill="none" stroke={GREEN} strokeWidth="2" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" strokeLinecap="round" />}
          </svg>
          {a && active !== null && (
            <>
              <div className="pointer-events-none absolute inset-y-0 border-l border-gray-300" style={{ left: `${x(active)}%` }} aria-hidden="true" />
              <span
                className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white"
                style={{ left: `${x(active)}%`, top: `${y(a.value)}%`, background: GREEN }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute top-0 z-10 w-max max-w-44 rounded-lg bg-gray-900 px-2.5 py-1.5 text-xs text-white shadow-lg"
                style={x(active) > 60 ? { right: `${100 - x(active)}%`, marginRight: 8 } : { left: `${x(active)}%`, marginLeft: 8 }}
                role="status"
              >
                <p className="text-gray-300">
                  {a.full}
                  {lastOpen && active === n - 1 && " · đang đếm"}
                </p>
                <p className="font-semibold tabular-nums">{fmt(a.value)} lượt</p>
                {a.prev !== null && <p className="tabular-nums text-gray-300">Kỳ trước: {fmt(a.prev)}</p>}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="relative ml-9 mt-1.5 h-4 text-[11px] text-gray-500" aria-hidden="true">
        {points.map((p, i) =>
          i % every === 0 ? (
            <span
              key={i}
              className={`absolute whitespace-nowrap ${n > 1 && x(i) > 92 ? "-translate-x-full" : n > 1 && x(i) < 8 ? "" : "-translate-x-1/2"}`}
              style={{ left: `${x(i)}%` }}
            >
              {p.short}
            </span>
          ) : null,
        )}
      </div>
      <table className="sr-only">
        <thead>
          <tr>
            <th>Thời gian</th>
            <th>Lượt vào</th>
            <th>Kỳ trước</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p, i) => (
            <tr key={i}>
              <th scope="row">{p.full}</th>
              <td>{p.value}</td>
              <td>{p.prev ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
