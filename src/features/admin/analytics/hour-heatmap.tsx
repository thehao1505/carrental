"use client";

import { useState } from "react";

const DAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
const SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const fmt = (n: number) => n.toLocaleString("vi-VN");
const pad = (n: number) => String(n).padStart(2, "0");

/** One green from near-white (few) to the brand forest (many); empty cells stay grey. */
const shade = (v: number, max: number) => (v === 0 ? "#f3f4f6" : `rgba(26, 110, 66, ${0.12 + 0.88 * (v / max)})`);

/**
 * When people visit: weekday × hour of day, darker = more visits. Tap or
 * hover a cell for its number; the line above names the busiest slot.
 */
export function HourHeatmap({ heat }: { heat: number[][] }) {
  const [active, setActive] = useState<[number, number] | null>(null);
  const max = Math.max(...heat.flat(), 1);
  let peak: [number, number] = [0, 0];
  heat.forEach((row, d) => row.forEach((v, h) => v > heat[peak[0]][peak[1]] && (peak = [d, h])));
  const [d, h] = active ?? peak;
  const totalByDay = heat.map((r) => r.reduce((s, v) => s + v, 0));
  const busiestDay = totalByDay.indexOf(Math.max(...totalByDay));

  return (
    <figure>
      <p className="mb-3 min-h-5 text-sm" aria-live="polite">
        {active === null && <span className="text-gray-500">Đông nhất · </span>}
        <span className="text-gray-700">
          {DAYS[d]}, {pad(h)}:00–{pad(h)}:59:{" "}
        </span>
        <span className="font-semibold tabular-nums text-gray-900">{fmt(heat[d][h])} lượt</span>
      </p>
      <div className="grid grid-cols-[1.75rem_repeat(24,minmax(0,1fr))] gap-[2px]" onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}>
        {heat.map((row, di) => (
          <div key={di} className="contents">
            <span className={`pr-1 text-[11px] leading-[14px] ${di === busiestDay ? "font-semibold text-gray-900" : "text-gray-500"}`}>{SHORT[di]}</span>
            {row.map((v, hi) => (
              <button
                key={hi}
                type="button"
                aria-label={`${DAYS[di]}, ${hi} giờ: ${fmt(v)} lượt`}
                onPointerEnter={() => setActive([di, hi])}
                onClick={() => setActive([di, hi])}
                onFocus={() => setActive([di, hi])}
                className={`aspect-square min-h-3 rounded-[3px] focus:outline-none ${active?.[0] === di && active?.[1] === hi ? "ring-2 ring-gray-900" : ""}`}
                style={{ background: shade(v, max) }}
              />
            ))}
          </div>
        ))}
        <span />
        {Array.from({ length: 24 }, (_, hi) => (
          <span key={hi} className="text-center text-[10px] text-gray-400">
            {hi % 3 === 0 ? hi : ""}
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-gray-500" aria-hidden="true">
        Ít
        {[0.15, 0.35, 0.55, 0.75, 1].map((t) => (
          <span key={t} className="size-3 rounded-[3px]" style={{ background: shade(t * max, max) }} />
        ))}
        Nhiều
      </div>
    </figure>
  );
}
