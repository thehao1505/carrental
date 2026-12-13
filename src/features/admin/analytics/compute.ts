/** Period ranges and small counting helpers for /admin/analytics, in Vietnam time. */

export const ranges = {
  "7d": { label: "7 ngày", days: 7, bucket: "day" },
  "30d": { label: "30 ngày", days: 30, bucket: "day" },
  "90d": { label: "90 ngày", days: 90, bucket: "week" },
  "12m": { label: "12 tháng", days: 365, bucket: "month" },
} as const;
export type RangeKey = keyof typeof ranges;

const VN_OFFSET = 7 * 3600_000;
const DAY = 86_400_000;

/** Midnight (Vietnam time) of the day containing t, as a UTC timestamp. */
const vnDayStart = (t: number) => Math.floor((t + VN_OFFSET) / DAY) * DAY - VN_OFFSET;

export function periodBounds(range: RangeKey, now = Date.now()) {
  const { days, bucket } = ranges[range];
  let start: number;
  if (bucket === "month") {
    const d = new Date(now + VN_OFFSET);
    start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 11, 1) - VN_OFFSET;
  } else {
    start = vnDayStart(now) - (days - 1) * DAY;
  }
  const length = now - start;
  return { start, end: now, prevStart: start - length };
}

export type Row = { label: string; value: number };

export function countBy<T>(items: T[], key: (item: T) => string | null | undefined): Row[] {
  const m = new Map<string, number>();
  for (const it of items) {
    const k = key(it);
    if (!k) continue;
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}
