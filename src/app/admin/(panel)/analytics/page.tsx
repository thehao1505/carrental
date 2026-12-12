import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { and, count, eq, gte, isNotNull, min, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { leadStatuses } from "@/db/schema";
import { requireUser } from "@/lib/admin/auth";
import { sourceLabel, statusLabel, vehicleLabel, visitSourceLabel, vnd } from "@/features/admin/format";
import { BarList } from "@/features/admin/analytics/bar-list";
import { ColumnChart } from "@/features/admin/analytics/column-chart";
import { StatTile } from "@/features/admin/analytics/stat-tile";
import { LivePanel } from "@/features/admin/analytics/live-panel";
import { TrafficSection } from "@/features/admin/analytics/traffic-section";
import { liveSnapshot } from "@/features/admin/analytics/traffic";
import { buckets, countBy, periodBounds, periodStats, ranges, type RangeKey } from "@/features/admin/analytics/compute";

export const metadata: Metadata = { title: "Thống kê" };

type Props = { searchParams: Promise<{ range?: string }> };

const pageName = (path: string) => {
  if (!path) return null;
  if (path === "/" || path === "/en") return path === "/" ? "Trang chủ" : "Trang chủ (EN)";
  return path;
};

function delta(cur: number | null, prev: number | null, opts: { upIsGood: boolean; percentPoints?: boolean; format?: (n: number) => string }) {
  if (cur == null || prev == null) return null;
  if (opts.percentPoints) {
    const diff = Math.round((cur - prev) * 100);
    if (diff === 0) return { text: "Không đổi so với kỳ trước", direction: "flat" as const, good: null };
    return { text: `${diff > 0 ? "+" : ""}${diff} điểm % so với kỳ trước`, direction: diff > 0 ? ("up" as const) : ("down" as const), good: diff > 0 === opts.upIsGood };
  }
  if (prev === 0) return cur === 0 ? { text: "Không đổi so với kỳ trước", direction: "flat" as const, good: null } : { text: "Kỳ trước chưa có", direction: "flat" as const, good: null };
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return { text: "Không đổi so với kỳ trước", direction: "flat" as const, good: null };
  return { text: `${pct > 0 ? "+" : ""}${pct}% so với kỳ trước`, direction: pct > 0 ? ("up" as const) : ("down" as const), good: pct > 0 === opts.upIsGood };
}

const minutes = (m: number | null) => {
  if (m == null) return "—";
  if (m < 60) return `${Math.round(m)} phút`;
  if (m < 48 * 60) return `${(m / 60).toFixed(1).replace(".0", "").replace(".", ",")} giờ`;
  return `${Math.round(m / 1440)} ngày`;
};

const compactVnd = (n: number) =>
  n >= 1_000_000_000 ? `${(n / 1e9).toFixed(1).replace(".", ",")} tỷ` : n >= 1_000_000 ? `${(n / 1e6).toFixed(1).replace(".0", "").replace(".", ",")} tr` : vnd(n);

export default async function AnalyticsPage({ searchParams }: Props) {
  await requireUser();
  const sp = await searchParams;
  const range: RangeKey = sp.range && sp.range in ranges ? (sp.range as RangeKey) : "30d";
  const { start, end, prevStart } = periodBounds(range);

  const db = await getDb();
  const { leads, leadActivities, customers } = schema;
  const since = new Date(prevStart);
  // A Date can't go into a raw sql`` template: drizzle turns off postgres-js's
  // date serializer, so on Supabase it throws (PGlite locally doesn't). Columns
  // compared with gte()/lt() convert dates themselves; raw SQL gets a string.
  const startIso = new Date(start).toISOString();
  // One wave of queries, not two: each round trip from the function to the
  // database costs tens of milliseconds, so nothing here waits on another query.
  const [rows, firsts, [customerCounts], [waiting], live] = await Promise.all([
    db
      .select({
        id: leads.id,
        status: leads.status,
        quotedPrice: leads.quotedPrice,
        createdAt: leads.createdAt,
        source: leads.source,
        locale: leads.locale,
        page: leads.page,
        vehicle: leads.vehicle,
        visitSource: leads.visitSource,
      })
      .from(leads)
      .where(gte(leads.createdAt, since)),
    // First staff action on each lead in both periods, for response time.
    db
      .select({ leadId: leadActivities.leadId, at: min(leadActivities.createdAt) })
      .from(leadActivities)
      .innerJoin(leads, eq(leads.id, leadActivities.leadId))
      .where(and(gte(leads.createdAt, since), isNotNull(leadActivities.userId)))
      .groupBy(leadActivities.leadId),
    db
      .select({
        current: sql<number>`count(*) filter (where ${customers.createdAt} >= ${startIso}::timestamptz)`.mapWith(Number),
        previous: sql<number>`count(*) filter (where ${customers.createdAt} < ${startIso}::timestamptz)`.mapWith(Number),
      })
      .from(customers)
      .where(gte(customers.createdAt, since)),
    db.select({ n: count() }).from(leads).where(eq(leads.status, "new")),
    liveSnapshot(db),
  ]);
  const newCustomers = { n: customerCounts.current };
  const prevCustomers = { n: customerCounts.previous };
  const firstAction = new Map(firsts.filter((f) => f.at).map((f) => [f.leadId, new Date(f.at!).getTime()]));

  const current = rows.filter((r) => r.createdAt.getTime() >= start);
  const previous = rows.filter((r) => r.createdAt.getTime() < start);
  const cur = periodStats(current, firstAction);
  const prev = periodStats(previous, firstAction);

  const series = buckets(range, start, end, current.map((r) => r.createdAt.getTime()));
  const funnel = leadStatuses.map((s) => ({ label: statusLabel[s], value: current.filter((r) => r.status === s).length }));
  const bySource = countBy(current, (r) => sourceLabel[r.source]);
  const byLocale = countBy(current, (r) => (r.locale === "en" ? "Trang tiếng Anh" : "Trang tiếng Việt"));
  const byPage = countBy(current, (r) => pageName(r.page)).slice(0, 8);
  const byVehicle = countBy(current.filter((r) => r.source === "booking"), (r) => vehicleLabel[r.vehicle ?? ""] ?? r.vehicle);
  const byVisitSource = countBy(current, (r) => (r.visitSource ? visitSourceLabel[r.visitSource] : null));
  const unit = "đơn";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Thống kê</h1>
        <nav aria-label="Khoảng thời gian" className="flex gap-1 rounded-lg bg-white p-1 ring-1 ring-black/5">
          {(Object.keys(ranges) as RangeKey[]).map((k) => (
            <Link
              key={k}
              href={k === "30d" ? "/admin/analytics" : `/admin/analytics?range=${k}`}
              aria-current={k === range ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm ${k === range ? "bg-forest-500 font-medium text-white" : "text-gray-600 hover:bg-gray-50"}`}
            >
              {ranges[k].label}
            </Link>
          ))}
        </nav>
      </div>

      <LivePanel initial={live} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Đơn & yêu cầu"
          value={cur.leads.toLocaleString("vi-VN")}
          delta={delta(cur.leads, prev.leads, { upIsGood: true })}
          hint={waiting.n ? `${waiting.n} đơn đang ở trạng thái Mới` : undefined}
        />
        <StatTile
          label="Tỷ lệ chốt"
          value={cur.winRate == null ? "—" : `${Math.round(cur.winRate * 100)}%`}
          delta={delta(cur.winRate, prev.winRate, { upIsGood: true, percentPoints: true })}
          hint="Đã chốt + Hoàn thành / tổng đơn"
        />
        <StatTile
          label="Doanh thu đã chốt"
          value={compactVnd(cur.revenue)}
          delta={delta(cur.revenue, prev.revenue, { upIsGood: true })}
          hint="Theo giá đã báo khách"
        />
        <StatTile
          label="Thời gian phản hồi"
          value={minutes(cur.responseMinutes)}
          delta={delta(cur.responseMinutes, prev.responseMinutes, { upIsGood: false })}
          hint="Trung vị, từ lúc nhận đơn tới thao tác đầu tiên"
        />
      </div>

      <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">
            Đơn theo {ranges[range].bucket === "day" ? "ngày" : ranges[range].bucket === "week" ? "tuần" : "tháng"}
          </h2>
          <p className="text-sm text-gray-500">
            {newCustomers.n} khách mới
            {delta(newCustomers.n, prevCustomers.n, { upIsGood: true }) && ` · ${delta(newCustomers.n, prevCustomers.n, { upIsGood: true })!.text}`}
          </p>
        </div>
        <ColumnChart data={series} unit={unit} />
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <h2 className="mb-4 font-semibold">Trạng thái đơn trong kỳ</h2>
          <BarList rows={funnel} />
        </section>
        <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <h2 className="mb-4 font-semibold">Trang khách gửi đơn</h2>
          <BarList rows={byPage} empty="Chưa có đơn nào ghi lại trang gửi." />
        </section>
        <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <h2 className="mb-4 font-semibold">Loại xe khách hỏi</h2>
          <BarList rows={byVehicle} empty="Chưa có đơn đặt xe online." />
        </section>
        <section className="space-y-6 rounded-xl bg-white p-5 ring-1 ring-black/5">
          <div>
            <h2 className="mb-4 font-semibold">Nguồn đơn</h2>
            <BarList rows={bySource} />
          </div>
          <div>
            <h2 className="mb-4 font-semibold">Ngôn ngữ</h2>
            <BarList rows={byLocale} />
          </div>
        </section>
      </div>

      <Suspense fallback={<p className="text-sm text-gray-500">Đang tải số khách vào web…</p>}>
        <TrafficSection start={start} leadSources={byVisitSource} />
      </Suspense>
    </div>
  );
}
