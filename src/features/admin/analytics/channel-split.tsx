import type { ChannelRow } from "./traffic";

const fmt = (n: number) => n.toLocaleString("vi-VN");

/**
 * Where visits came from, as one bar split into five channels (fixed colours,
 * 2px gaps) over a legend that carries every number, so colour never reads alone.
 */
export function ChannelSplit({ rows }: { rows: ChannelRow[] }) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  if (!total) return <p className="py-6 text-center text-sm text-gray-500">Chưa có lượt vào nào.</p>;
  const shown = rows.filter((r) => r.value > 0);
  const pct = (v: number) => Math.round((v / total) * 100);
  return (
    <div>
      <div className="flex h-5 gap-[2px] overflow-hidden rounded-[4px]" role="img" aria-label={shown.map((r) => `${r.label} ${pct(r.value)}%`).join(", ")}>
        {shown.map((r) => (
          <div key={r.key} className="h-full" style={{ width: `${(r.value / total) * 100}%`, background: r.color }} title={`${r.label}: ${fmt(r.value)} lượt`} />
        ))}
      </div>
      <ul className="mt-4 divide-y divide-gray-100">
        {rows.map((r) => (
          <li key={r.key} className="flex items-start gap-3 py-2.5 text-sm">
            <span className="mt-1 size-3 shrink-0 rounded-sm" style={{ background: r.color }} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="text-gray-900">{r.label}</span>
              {r.parts.length > 1 && (
                <span className="block text-xs text-gray-500">{r.parts.map((p) => `${p.label} ${fmt(p.value)}`).join(" · ")}</span>
              )}
            </span>
            <span className="shrink-0 text-right tabular-nums">
              <span className="font-semibold text-gray-900">{pct(r.value)}%</span>
              <span className="block text-xs text-gray-500">{fmt(r.value)} lượt</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
