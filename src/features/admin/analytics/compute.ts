/** Period ranges and small counting helpers for /admin/analytics, in Vietnam time. */

export const ranges = {
  today: { label: "Hôm nay", days: 1, bucket: "hour" },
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

/** A Vietnam calendar day as "YYYY-MM-DD", the value format of <input type="date">. */
export const vnIsoDay = (t: number) => new Date(t + VN_OFFSET).toISOString().slice(0, 10);

/** Longest custom range; visits older than 400 days are deleted anyway. */
export const MAX_CUSTOM_DAYS = 400;

/**
 * A custom period from two "YYYY-MM-DD" days (Vietnam time, both included).
 * Swaps them if reversed, stops at today and caps the length; null if either
 * isn't a real day.
 */
export function customBounds(from: string | undefined, to: string | undefined, now = Date.now()) {
  const day = (s: string | undefined) => {
    if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const t = Date.parse(`${s}T00:00:00Z`);
    return Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s ? null : t - VN_OFFSET;
  };
  let a = day(from);
  let b = day(to);
  if (a == null || b == null) return null;
  if (a > b) [a, b] = [b, a];
  const today = vnDayStart(now);
  b = Math.min(b, today);
  a = Math.min(a, b);
  a = Math.max(a, b - (MAX_CUSTOM_DAYS - 1) * DAY);
  return { start: a, end: Math.min(b + DAY, now), lastDay: b };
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

export type Bucket = "hour" | "day" | "week" | "month";

/** Column size for a custom period, by its length. */
export function bucketFor(start: number, end: number): Bucket {
  const days = (end - start) / DAY;
  return days <= 1 ? "hour" : days <= 62 ? "day" : days <= 200 ? "week" : "month";
}

/**
 * Which column a moment falls in, as a number: the same arithmetic as the SQL
 * in traffic.ts (Vietnam time; weeks start on Monday).
 */
export function bucketKey(t: number, bucket: Bucket): number {
  const v = t + VN_OFFSET;
  if (bucket === "hour") return Math.floor(v / 3600_000);
  if (bucket === "day") return Math.floor(v / DAY);
  if (bucket === "week") return Math.floor((v + 3 * DAY) / (7 * DAY));
  const d = new Date(v);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Short axis label and a full one for the tooltip. */
export function bucketLabel(key: number, bucket: Bucket): { short: string; full: string } {
  if (bucket === "month") {
    const y = Math.floor(key / 12);
    const m = (key % 12) + 1;
    return { short: `T${m}`, full: `Tháng ${m}/${y}` };
  }
  if (bucket === "hour") {
    const h = key % 24;
    return { short: `${h}h`, full: `${pad(h)}:00–${pad(h)}:59` };
  }
  const day = bucket === "day" ? key * DAY : key * 7 * DAY - 3 * DAY;
  const d = new Date(day);
  const dm = `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}`;
  if (bucket === "day") return { short: dm, full: `Ngày ${dm}/${d.getUTCFullYear()}` };
  return { short: dm, full: `Tuần từ ${dm}/${d.getUTCFullYear()}` };
}

/** Every column from start to end, so empty hours and days show as zero. */
export function bucketKeys(start: number, end: number, bucket: Bucket): number[] {
  const first = bucketKey(start, bucket);
  const last = bucketKey(Math.max(start, end - 1), bucket);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

/**
 * The 11 visit sources folded into 5 channels, in a fixed order so each
 * channel keeps its colour (categorical slots 1–5, validated as a set).
 */
export const channels = [
  { key: "search", label: "Tìm kiếm", color: "#257de0", sources: ["google", "coccoc", "bing"] },
  { key: "ads", label: "Quảng cáo", color: "#f47230", sources: ["google_ads"] },
  { key: "social", label: "Mạng xã hội", color: "#00b894", sources: ["facebook", "zalo", "tiktok", "youtube"] },
  { key: "ai", label: "ChatGPT / AI", color: "#f2a600", sources: ["ai"] },
  { key: "direct", label: "Gõ thẳng & web khác", color: "#ee7fac", sources: ["direct", "other"] },
] as const;
