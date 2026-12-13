import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getDb } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { LivePanel } from "@/features/admin/analytics/live-panel";
import { TrafficSection } from "@/features/admin/analytics/traffic-section";
import { liveSnapshot } from "@/features/admin/analytics/traffic";
import { periodBounds, ranges, type RangeKey } from "@/features/admin/analytics/compute";

export const metadata: Metadata = { title: "Thống kê" };

type Props = { searchParams: Promise<{ range?: string }> };

/** Visitors on the public site: who is on it now, and where people came from in the period. */
export default async function AnalyticsPage({ searchParams }: Props) {
  await requireUser();
  const sp = await searchParams;
  const range: RangeKey = sp.range && sp.range in ranges ? (sp.range as RangeKey) : "30d";
  const { start } = periodBounds(range);
  const live = await liveSnapshot(await getDb());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Thống kê</h1>
        <nav aria-label="Khoảng thời gian" className="grid w-full grid-cols-4 gap-1 rounded-lg bg-white p-1 ring-1 ring-black/5 sm:flex sm:w-auto">
          {(Object.keys(ranges) as RangeKey[]).map((k) => (
            <Link
              key={k}
              href={k === "30d" ? "/admin/analytics" : `/admin/analytics?range=${k}`}
              aria-current={k === range ? "page" : undefined}
              className={`whitespace-nowrap rounded-md px-2 py-2 text-center text-sm sm:px-3 sm:py-1.5 ${k === range ? "bg-forest-500 font-medium text-white" : "text-gray-600 hover:bg-gray-50"}`}
            >
              {ranges[k].label}
            </Link>
          ))}
        </nav>
      </div>

      <LivePanel initial={live} />

      <Suspense fallback={<p className="text-sm text-gray-500">Đang tải số khách vào web…</p>}>
        <TrafficSection start={start} />
      </Suspense>
    </div>
  );
}
