"use client";

import { useState } from "react";
import type { Bucket } from "./compute";

/** Clean tick step: 1, 2, 5 × 10^n, about four gridlines. */
function niceMax(max: number): { top: number; step: number } {
  if (max <= 4) return { top: Math.max(max, 1), step: 1 };
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  return { top: Math.ceil(max / step) * step, step };
}

/**
 * Leads per period as columns. Single series, so no legend: the card title
 * names it. Hover or focus a column for its exact count; only the tallest
 * column carries a direct label. A table of every value sits under the chart.
 */
export function ColumnChart({ data, unit }: { data: Bucket[]; unit: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  const { top, step } = niceMax(max);
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
  const peak = data.findIndex((d) => d.value === max && max > 0);
  // About six labels: enough to place a column in time without crowding a phone screen.
  const labelEvery = Math.ceil(data.length / 6);
  const H = 180;

  return (
    <div>
      <div className="relative flex gap-2">
        <div className="relative w-6 shrink-0 text-right text-[11px] tabular-nums text-gray-500" style={{ height: H }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: H - (t / top) * H }}>
              {t}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" style={{ height: H }} onMouseLeave={() => setActive(null)}>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-gray-100" style={{ top: H - (t / top) * H }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => (
              <div
                key={d.key}
                role="img"
                tabIndex={0}
                aria-label={`${d.long}: ${d.value} ${unit}`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="group relative flex h-full flex-1 items-end justify-center outline-none"
              >
                {active === i && <div className="absolute inset-0 rounded bg-gray-100/70" />}
                {i === peak && active === null && (
                  <span className="absolute text-[11px] font-medium tabular-nums text-gray-700" style={{ bottom: (d.value / top) * H + 4 }}>
                    {d.value}
                  </span>
                )}
                <div
                  className="relative w-full max-w-6 rounded-t-[4px] bg-[#339e66] group-focus-visible:ring-2 group-focus-visible:ring-forest-500"
                  style={{ height: d.value ? Math.max((d.value / top) * H, 2) : 0 }}
                />
              </div>
            ))}
          </div>
          {active !== null && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1.5 text-xs text-white shadow-lg"
              style={{
                left: `${((active + 0.5) / data.length) * 100}%`,
                bottom: Math.min((data[active].value / top) * H + 8, H - 30),
              }}
            >
              <span className="text-gray-300">{data[active].long}</span>
              <br />
              <span className="font-semibold tabular-nums">
                {data[active].value} {unit}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="ml-8 mt-1.5 flex gap-[2px] text-[11px] text-gray-500">
        {data.map((d, i) => (
          <span key={d.key} className="flex-1 overflow-visible whitespace-nowrap text-center">
            {i % labelEvery === 0 ? d.label : ""}
          </span>
        ))}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-gray-500 hover:text-gray-900">Xem dạng bảng</summary>
        <table className="mt-2 w-full text-left">
          <tbody>
            {data.map((d) => (
              <tr key={d.key} className="border-t border-gray-100">
                <td className="py-1 text-gray-600">{d.long}</td>
                <td className="py-1 text-right tabular-nums">{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
