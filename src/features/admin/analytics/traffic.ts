import "server-only";
import { and, count, desc, gte, lt, min, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { schema } from "@/db";
import type { VisitSource } from "@/lib/visits/source";
import { visitSourceLabel } from "@/features/admin/format";
import { bucketKeys, bucketLabel, channels, countBy, type Bucket, type Row } from "./compute";

/**
 * Visitor numbers for /admin/analytics, from the visits table that
 * src/app/api/presence keeps fresh. A visit counts as "on the site" from its
 * first heartbeat until ONLINE_S after its last one (the beacon beats every 30 s).
 */

const ONLINE_S = 75;
const VN_OFFSET = 7 * 3600_000;
const DAY = 86_400_000;

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(["vi"], { type: "region" });
  } catch {
    return null;
  }
})();

/** "Buon Ma Thuot", or "Singapore (nước ngoài)" style for other countries. */
export function placeLabel(p: { country: string | null; region: string | null; city: string | null }): string | null {
  if (p.country && p.country !== "VN") {
    const name = regionNames?.of(p.country) ?? p.country;
    return p.city && p.city !== name && p.city !== p.country ? `${p.city}, ${name}` : name;
  }
  return p.city ?? (p.region ? `Vùng ${p.region}` : null);
}

export type LiveSnapshot = {
  at: number;
  now: number;
  mobile: number;
  desktop: number;
  pages: Row[];
  sources: Row[];
  places: Row[];
  peakToday: { n: number; at: number | null };
};

/** Most people on the site at once, from [start, lastSeen + ONLINE_S] intervals. */
export function peakOf(intervals: { start: number; end: number }[]): { n: number; at: number | null } {
  const events: [number, number][] = [];
  for (const { start, end } of intervals) events.push([start, 1], [end, -1]);
  // Ends before starts at the same instant, so touching visits don't overlap.
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let cur = 0;
  let best = { n: 0, at: null as number | null };
  for (const [t, d] of events) {
    cur += d;
    if (cur > best.n) best = { n: cur, at: t };
  }
  return best;
}

export async function liveSnapshot(db: Db): Promise<LiveSnapshot> {
  const { visits } = schema;
  const now = Date.now();
  const todayStart = Math.floor((now + VN_OFFSET) / DAY) * DAY - VN_OFFSET;
  const [active, today] = await Promise.all([
    db
      .select({ path: visits.path, source: visits.source, device: visits.device, country: visits.country, region: visits.region, city: visits.city })
      .from(visits)
      .where(sql`${visits.lastSeen} > now() - make_interval(secs => ${ONLINE_S})`),
    db
      .select({ start: visits.startedAt, last: visits.lastSeen })
      .from(visits)
      .where(gte(visits.lastSeen, new Date(todayStart))),
  ]);
  const peakToday = peakOf(
    today.map((v) => ({ start: Math.max(v.start.getTime(), todayStart), end: v.last.getTime() + ONLINE_S * 1000 })),
  );
  return {
    at: now,
    now: active.length,
    mobile: active.filter((v) => v.device === "mobile").length,
    desktop: active.filter((v) => v.device !== "mobile").length,
    pages: countBy(active, (v) => (v.path === "/" ? "Trang chủ" : v.path === "/en" ? "Trang chủ (EN)" : v.path)).slice(0, 6),
    sources: countBy(active, (v) => visitSourceLabel[v.source]),
    places: countBy(active, (v) => placeLabel(v) ?? "Không rõ").slice(0, 6),
    peakToday: peakToday.n >= active.length ? peakToday : { n: active.length, at: now },
  };
}

export type LandingRow = { landing: string; total: number; sources: { source: VisitSource; n: number }[] };

export type SeriesPoint = { short: string; full: string; value: number; /** Same column of the period before. */ prev: number | null };

export type ChannelRow = { key: string; label: string; color: string; value: number; parts: Row[] };

export type TrafficReport = {
  visits: number;
  /** Visits in the period just before, of the same length; null if counting hadn't started. */
  prevVisits: number | null;
  mobile: number;
  /** Pages opened per visit, on average. */
  pagesPerVisit: number;
  bucket: Bucket;
  series: SeriesPoint[];
  channels: ChannelRow[];
  /** Visits by weekday (0 = Monday) × hour, Vietnam time. */
  heat: number[][];
  /** When counting began, if that falls inside the period. */
  countingSince: number | null;
  sources: Row[];
  places: Row[];
  landings: LandingRow[];
};

/** SQL for bucketKey() in compute.ts: the column a visit falls in. */
function bucketSql(bucket: Bucket) {
  const { startedAt } = schema.visits;
  const vn = sql`(extract(epoch from ${startedAt}) + ${sql.raw(String(VN_OFFSET / 1000))})`;
  if (bucket === "hour") return sql<number>`floor(${vn} / 3600)::int`;
  if (bucket === "day") return sql<number>`floor(${vn} / 86400)::int`;
  if (bucket === "week") return sql<number>`floor((${vn} + 3 * 86400) / 604800)::int`;
  const local = sql`(${startedAt} + interval '7 hours')`;
  return sql<number>`(extract(year from ${local}) * 12 + extract(month from ${local}) - 1)::int`;
}

export async function trafficReport(db: Db, start: number, end: number, bucket: Bucket): Promise<TrafficReport> {
  const { visits } = schema;
  const inPeriod = and(gte(visits.startedAt, new Date(start)), lt(visits.startedAt, new Date(end)));
  const prevStart = start - (end - start);
  const key = bucketSql(bucket);
  const vnTs = sql`(${visits.startedAt} + interval '7 hours')`;
  const dow = sql<number>`((extract(isodow from ${vnTs}) - 1))::int`;
  const hour = sql<number>`(extract(hour from ${vnTs}))::int`;
  const [bySourceLanding, byPlace, [first], byBucket, [prev], prevByBucket, byHour] = await Promise.all([
    db
      .select({ landing: visits.landing, source: visits.source, n: count() })
      .from(visits)
      .where(inPeriod)
      .groupBy(visits.landing, visits.source),
    db
      .select({ country: visits.country, region: visits.region, city: visits.city, n: count() })
      .from(visits)
      .where(inPeriod)
      .groupBy(visits.country, visits.region, visits.city)
      .orderBy(desc(count())),
    db.select({ at: min(visits.startedAt) }).from(visits),
    db
      .select({
        key,
        n: count(),
        mobile: sql<number>`count(*) filter (where ${visits.device} = 'mobile')`.mapWith(Number),
        pages: sql<number>`coalesce(sum(${visits.pages}), 0)`.mapWith(Number),
      })
      .from(visits)
      .where(inPeriod)
      .groupBy(key),
    db
      .select({ n: count() })
      .from(visits)
      .where(and(gte(visits.startedAt, new Date(prevStart)), lt(visits.startedAt, new Date(start)))),
    db
      .select({ key, n: count() })
      .from(visits)
      .where(and(gte(visits.startedAt, new Date(prevStart)), lt(visits.startedAt, new Date(start))))
      .groupBy(key),
    db.select({ dow, hour, n: count() }).from(visits).where(inPeriod).groupBy(dow, hour),
  ]);

  const sum = (rows: { n: number }[]) => rows.reduce((s, r) => s + r.n, 0);
  const merge = (pairs: [string, number][]): Row[] => {
    const m = new Map<string, number>();
    for (const [k, n] of pairs) m.set(k, (m.get(k) ?? 0) + n);
    return [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  };

  const landingMap = new Map<string, LandingRow>();
  for (const r of bySourceLanding) {
    const row = landingMap.get(r.landing) ?? { landing: r.landing, total: 0, sources: [] };
    row.total += r.n;
    row.sources.push({ source: r.source, n: r.n });
    landingMap.set(r.landing, row);
  }
  const landings = [...landingMap.values()]
    .sort((a, b) => b.total - a.total)
    .slice(0, 12)
    .map((l) => ({ ...l, sources: l.sources.sort((a, b) => b.n - a.n) }));

  const firstAt = first?.at ? new Date(first.at).getTime() : null;
  const perBucket = new Map(byBucket.map((r) => [Number(r.key), r.n]));
  const prevPerBucket = new Map(prevByBucket.map((r) => [Number(r.key), r.n]));
  const keys = bucketKeys(start, end, bucket);
  const prevKeys = bucketKeys(prevStart, start, bucket);
  const prevKnown = firstAt !== null && firstAt <= prevStart;
  const bySource = new Map<string, number>();
  for (const r of bySourceLanding) bySource.set(r.source, (bySource.get(r.source) ?? 0) + r.n);
  const heat = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  for (const r of byHour) heat[Number(r.dow)][Number(r.hour)] = r.n;
  const total = sum(bySourceLanding);
  const pages = byBucket.reduce((s, r) => s + r.pages, 0);
  return {
    visits: total,
    prevVisits: firstAt !== null && firstAt <= prevStart ? prev.n : null,
    mobile: byBucket.reduce((s, r) => s + r.mobile, 0),
    pagesPerVisit: total ? pages / total : 0,
    bucket,
    // Column i of this period against column i of the one before (same length, same bucket).
    series: keys.map((k, i) => ({
      ...bucketLabel(k, bucket),
      value: perBucket.get(k) ?? 0,
      prev: prevKnown && i < prevKeys.length ? (prevPerBucket.get(prevKeys[i]) ?? 0) : null,
    })),
    channels: channels.map((c) => {
      const parts = c.sources
        .map((src) => ({ label: visitSourceLabel[src], value: bySource.get(src) ?? 0 }))
        .filter((r) => r.value > 0)
        .sort((a, b) => b.value - a.value);
      return { key: c.key, label: c.label, color: c.color, value: parts.reduce((s, r) => s + r.value, 0), parts };
    }),
    heat,
    // Only when counting began after the period's first day, not later that same day.
    countingSince: firstAt && firstAt >= start + 86_400_000 ? firstAt : null,
    sources: merge(bySourceLanding.map((r) => [visitSourceLabel[r.source], r.n])),
    places: merge(byPlace.map((r) => [placeLabel(r) ?? "Không rõ", r.n])).slice(0, 10),
    landings,
  };
}
