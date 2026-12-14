import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getDb } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { LivePanel } from "@/features/admin/analytics/live-panel";
import { TrafficSection } from "@/features/admin/analytics/traffic-section";
import { liveSnapshot } from "@/features/admin/analytics/traffic";
import { bucketFor, customBounds, periodBounds, ranges, vnIsoDay, type RangeKey } from "@/features/admin/analytics/compute";
import { isoDay } from "@/features/admin/format";

export const metadata: Metadata = { title: "Thống kê" };

type Props = { searchParams: Promise<{ range?: string; from?: string; to?: string }> };

/** Visitors on the public site: who is on it now, and where people came from in the period. */
export default async function AnalyticsPage({ searchParams }: Props) {
  await requireUser();
  const sp = await searchParams;
  const now = Date.now();
  // ?from=&to= (a custom period) wins over ?range= (a preset).
  const custom = customBounds(sp.from, sp.to, now);
  const range: RangeKey | null = custom ? null : sp.range && sp.range in ranges ? (sp.range as RangeKey) : "30d";
  const { start, end } = custom ?? periodBounds(range!, now);
  const firstDay = vnIsoDay(start);
  const lastDay = custom ? vnIsoDay(custom.lastDay) : vnIsoDay(now);
  const today = vnIsoDay(now);
  const label = firstDay === lastDay ? `Ngày ${isoDay(firstDay)}` : `Từ ${isoDay(firstDay)} đến ${isoDay(lastDay)}`;
  const bucket = range ? ranges[range].bucket : bucketFor(start, end);
  const against =
    range === "today" ? "so với cùng giờ hôm qua" : range ? `so với ${ranges[range].label} trước đó` : "so với kỳ trước, cùng độ dài";
  const live = await liveSnapshot(await getDb());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Thống kê</h1>
        <nav aria-label="Khoảng thời gian" className="grid w-full grid-cols-5 gap-1 rounded-lg bg-white p-1 ring-1 ring-black/5 sm:flex sm:w-auto">
          {(Object.keys(ranges) as RangeKey[]).map((k) => (
            <Link
              key={k}
              href={k === "30d" ? "/admin/analytics" : `/admin/analytics?range=${k}`}
              aria-current={k === range ? "page" : undefined}
              className={`whitespace-nowrap rounded-md px-1 py-2 text-center text-sm sm:px-3 sm:py-1.5 ${k === range ? "bg-forest-500 font-medium text-white" : "text-gray-600 hover:bg-gray-50"}`}
            >
              {ranges[k].label}
            </Link>
          ))}
        </nav>
        <form action="/admin/analytics" className="flex w-full flex-wrap items-end gap-2 sm:justify-end">
          <label className="min-w-0 flex-1 text-xs text-gray-500 sm:flex-none">
            Từ ngày
            <input
              type="date"
              name="from"
              defaultValue={firstDay}
              max={today}
              required
              className="mt-1 block w-full rounded-lg bg-white px-2.5 py-2 text-sm text-gray-900 ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-forest-500 sm:w-40"
            />
          </label>
          <label className="min-w-0 flex-1 text-xs text-gray-500 sm:flex-none">
            Đến ngày
            <input
              type="date"
              name="to"
              defaultValue={lastDay}
              max={today}
              required
              className="mt-1 block w-full rounded-lg bg-white px-2.5 py-2 text-sm text-gray-900 ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-forest-500 sm:w-40"
            />
          </label>
          <button
            type="submit"
            className={`rounded-lg px-4 py-2 text-sm font-medium ${custom ? "bg-forest-500 text-white hover:bg-forest-600" : "bg-white text-gray-700 ring-1 ring-black/10 hover:bg-gray-50"}`}
          >
            Xem
          </button>
        </form>
      </div>

      <LivePanel initial={live} />

      <Suspense fallback={<p className="text-sm text-gray-500">Đang tải số khách vào web…</p>}>
        <TrafficSection start={start} end={end} label={range === "today" ? `Hôm nay, ${label.toLowerCase()}` : label} bucket={bucket} against={against} />
      </Suspense>
    </div>
  );
}
