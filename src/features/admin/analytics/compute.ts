import type { Lead, LeadSource, LeadStatus } from "@/db/schema";

/**
 * Pure aggregation for /admin/analytics. Volumes are small (hundreds of leads
 * a month), so the page loads the period's rows and counts here rather than in
 * SQL; that also keeps day bucketing in Vietnam time without timezone SQL.
 */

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

export type Bucket = { key: string; label: string; long: string; value: number };

export function buckets(range: RangeKey, start: number, end: number, times: number[]): Bucket[] {
  const { bucket } = ranges[range];
  const out: Bucket[] = [];
  const index = new Map<string, Bucket>();
  const fmt = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", ...o });

  const keyOf = (t: number) => {
    const d = new Date(t + VN_OFFSET);
    if (bucket === "month") return `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    if (bucket === "week") return String(Math.floor((vnDayStart(t) - start) / (7 * DAY)));
    return String(vnDayStart(t));
  };

  if (bucket === "month") {
    const s = new Date(start + VN_OFFSET);
    for (let i = 0; i < 12; i++) {
      const t = Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + i, 1) - VN_OFFSET;
      const b = { key: keyOf(t), label: `T${new Date(t + VN_OFFSET).getUTCMonth() + 1}`, long: fmt(t, { month: "long", year: "numeric" }), value: 0 };
      out.push(b);
      index.set(b.key, b);
    }
  } else {
    const step = bucket === "week" ? 7 * DAY : DAY;
    for (let t = start; t <= end; t += step) {
      const last = Math.min(t + step - DAY, vnDayStart(end));
      const b = {
        key: keyOf(t),
        label: fmt(t, { day: "2-digit", month: "2-digit" }),
        long: bucket === "week" ? `${fmt(t, { day: "2-digit", month: "2-digit" })} – ${fmt(last, { day: "2-digit", month: "2-digit" })}` : fmt(t, { weekday: "long", day: "2-digit", month: "2-digit" }),
        value: 0,
      };
      out.push(b);
      index.set(b.key, b);
    }
  }
  for (const t of times) {
    const b = index.get(keyOf(t));
    if (b) b.value++;
  }
  return out;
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

export const isWon = (s: LeadStatus) => s === "won" || s === "done";

export type PeriodStats = {
  leads: number;
  winRate: number | null;
  revenue: number;
  /** Median minutes from a lead arriving to the first staff action on it. */
  responseMinutes: number | null;
};

export function periodStats(rows: Pick<Lead, "id" | "status" | "quotedPrice" | "createdAt">[], firstAction: Map<number, number>): PeriodStats {
  const won = rows.filter((l) => isWon(l.status));
  const waits = rows
    .map((l) => (firstAction.has(l.id) ? (firstAction.get(l.id)! - l.createdAt.getTime()) / 60_000 : null))
    .filter((m): m is number => m !== null && m >= 0)
    .sort((a, b) => a - b);
  const median = waits.length ? (waits.length % 2 ? waits[(waits.length - 1) / 2] : (waits[waits.length / 2 - 1] + waits[waits.length / 2]) / 2) : null;
  return {
    leads: rows.length,
    winRate: rows.length ? won.length / rows.length : null,
    revenue: won.reduce((s, l) => s + (l.quotedPrice ?? 0), 0),
    responseMinutes: median,
  };
}

export type { LeadSource };
