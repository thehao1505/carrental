import type { Row } from "./compute";

/**
 * Horizontal bars for a ranked breakdown. One hue (forest-400, validated on
 * white); the value sits at each bar tip in text ink, so the list doubles as
 * its own table. Bars are capped at 20px thick with a 4px rounded tip.
 */
export function BarList({ rows, total, empty = "Chưa có dữ liệu.", format = (n: number) => n.toLocaleString("vi-VN") }: {
  rows: Row[];
  /** Denominator for the share shown in the tooltip; defaults to the sum. */
  total?: number;
  empty?: string;
  format?: (n: number) => string;
}) {
  if (rows.length === 0) return <p className="py-6 text-center text-sm text-gray-500">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  const sum = total ?? rows.reduce((s, r) => s + r.value, 0);
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => {
        const share = sum ? Math.round((r.value / sum) * 100) : 0;
        return (
          <li key={r.label} title={`${r.label}: ${format(r.value)} (${share}%)`}>
            <div className="mb-1 flex justify-between gap-3 text-sm">
              <span className="truncate text-gray-700">{r.label}</span>
              <span className="shrink-0 tabular-nums text-gray-900">
                {format(r.value)} <span className="text-gray-500">· {share}%</span>
              </span>
            </div>
            <div className="h-2.5 rounded-r bg-gray-100">
              <div className="h-full rounded-r-[4px] bg-[#339e66]" style={{ width: `${Math.max((r.value / max) * 100, r.value ? 1.5 : 0)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
