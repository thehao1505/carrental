import "server-only";
import { and, count, gte, inArray, lt, min } from "drizzle-orm";
import type { Db } from "@/db";
import { schema } from "@/db";
import type { ContactKind } from "@/db/schema";
import { visitSourceLabel } from "@/features/admin/format";
import type { Row } from "./compute";

/**
 * Taps on the contact buttons for /admin/analytics, from the contact_clicks
 * table that src/app/api/contact-click fills.
 */

export const placementLabel: Record<string, string> = {
  floating: "Nút nổi góc phải",
  header: "Đầu trang",
  footer: "Chân trang",
  page: "Trong nội dung trang",
};

export type PageClicks = { path: string; total: number } & Record<ContactKind, number>;

export type ContactReport = {
  total: number;
  byKind: Record<ContactKind, number>;
  /** Same counts for the period just before; null if counting hadn't started then. */
  prevByKind: Record<ContactKind, number> | null;
  mobile: number;
  /** Visits in the period that tapped at least one button. */
  visitsWithTap: number;
  pages: PageClicks[];
  placements: Row[];
  sources: Row[];
  /** When counting began, if that falls inside the period. */
  countingSince: number | null;
};

const zero = (): Record<ContactKind, number> => ({ call: 0, zalo: 0, copy: 0 });

export async function contactReport(db: Db, start: number, end: number): Promise<ContactReport> {
  const { contactClicks: c, visits: v } = schema;
  const inPeriod = and(gte(c.at, new Date(start)), lt(c.at, new Date(end)));
  const prevStart = start - (end - start);
  const [byPathKind, byPlacement, bySource, [tappers], [first], prevKinds, byDevice] = await Promise.all([
    db.select({ path: c.path, kind: c.kind, n: count() }).from(c).where(inPeriod).groupBy(c.path, c.kind),
    db.select({ placement: c.placement, n: count() }).from(c).where(inPeriod).groupBy(c.placement),
    db.select({ source: c.source, n: count() }).from(c).where(inPeriod).groupBy(c.source),
    // Visits that started in the period and tapped, so the rate's top and bottom match.
    db
      .select({ n: count() })
      .from(v)
      .where(
        and(
          gte(v.startedAt, new Date(start)),
          lt(v.startedAt, new Date(end)),
          inArray(v.id, db.selectDistinct({ id: c.visitId }).from(c).where(inPeriod)),
        ),
      ),
    db.select({ at: min(c.at) }).from(c),
    db
      .select({ kind: c.kind, n: count() })
      .from(c)
      .where(and(gte(c.at, new Date(prevStart)), lt(c.at, new Date(start))))
      .groupBy(c.kind),
    db.select({ device: c.device, n: count() }).from(c).where(inPeriod).groupBy(c.device),
  ]);

  const byKind = zero();
  const pageMap = new Map<string, PageClicks>();
  for (const r of byPathKind) {
    byKind[r.kind] = (byKind[r.kind] ?? 0) + r.n;
    const row = pageMap.get(r.path) ?? { path: r.path, total: 0, ...zero() };
    row[r.kind] += r.n;
    row.total += r.n;
    pageMap.set(r.path, row);
  }
  const firstAt = first?.at ? new Date(first.at).getTime() : null;
  let prevByKind: Record<ContactKind, number> | null = null;
  if (firstAt !== null && firstAt <= prevStart) {
    prevByKind = zero();
    for (const r of prevKinds) prevByKind[r.kind] = r.n;
  }
  const rows = <T,>(list: T[], label: (r: T) => string, n: (r: T) => number): Row[] =>
    list.map((r) => ({ label: label(r), value: n(r) })).sort((a, b) => b.value - a.value);

  return {
    total: byKind.call + byKind.zalo + byKind.copy,
    byKind,
    prevByKind,
    mobile: byDevice.find((r) => r.device === "mobile")?.n ?? 0,
    visitsWithTap: tappers?.n ?? 0,
    pages: [...pageMap.values()].sort((a, b) => b.total - a.total).slice(0, 12),
    placements: rows(byPlacement, (r) => placementLabel[r.placement] ?? r.placement, (r) => r.n),
    sources: rows(bySource, (r) => (r.source ? visitSourceLabel[r.source] : "Không rõ"), (r) => r.n),
    countingSince: firstAt && firstAt >= start + 86_400_000 ? firstAt : null,
  };
}
