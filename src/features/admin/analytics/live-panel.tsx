"use client";

import { useEffect, useState } from "react";
import type { LiveSnapshot } from "./traffic";
import { BarList } from "./bar-list";

const POLL_MS = 15_000;

const clock = (t: number) => new Date(t).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" });

/** Visitors on the public site right now; refreshes itself while the tab is visible. */
export function LivePanel({ initial }: { initial: LiveSnapshot }) {
  const [data, setData] = useState(initial);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/admin/analytics/live", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as LiveSnapshot;
        if (alive) {
          setData(next);
          setStale(false);
        }
      } catch {
        if (alive) setStale(true);
      }
    };
    const timer = setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  return (
    <section aria-labelledby="live-h" className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="live-h" className="flex items-center gap-2 font-semibold">
          <span className="relative flex size-2.5" aria-hidden="true">
            <span className="absolute inline-flex size-full rounded-full bg-red-500 opacity-60 motion-safe:animate-ping" />
            <span className="relative inline-flex size-2.5 rounded-full bg-red-500" />
          </span>
          Đang xem ngay
        </h2>
        <p className={`text-xs ${stale ? "text-amber-700" : "text-gray-500"}`}>
          {stale ? `Mất kết nối, số lúc ${clock(data.at)}` : `Cập nhật ${clock(data.at)} · tự làm mới mỗi 15 giây`}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 lg:grid-cols-[minmax(0,180px)_repeat(3,minmax(0,1fr))]">
        <div className="flex items-end justify-between gap-4 border-b border-gray-100 pb-4 sm:col-span-3 lg:col-span-1 lg:block lg:space-y-4 lg:border-b-0 lg:pb-0">
          <div>
            <p className="text-4xl font-semibold tabular-nums tracking-tight" aria-live="polite">
              {data.now}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              người · {data.mobile} điện thoại, {data.desktop} máy tính
            </p>
          </div>
          <div className="text-right lg:text-left">
            <p className="text-xs text-gray-500">Cao nhất hôm nay</p>
            <p className="font-semibold tabular-nums">
              {data.peakToday.n}
              {data.peakToday.at && data.peakToday.n > 0 && <span className="font-normal text-gray-500"> lúc {clock(data.peakToday.at)}</span>}
            </p>
          </div>
        </div>
        {data.now === 0 ? (
          <p className="text-sm text-gray-500 sm:col-span-3 sm:self-center sm:text-center">Chưa có ai trên web.</p>
        ) : (
          <>
            <div className="min-w-0">
              <h3 className="mb-3 text-sm font-medium text-gray-700">Đang ở trang</h3>
              <BarList rows={data.pages} />
            </div>
            <div className="min-w-0">
              <h3 className="mb-3 text-sm font-medium text-gray-700">Đến từ</h3>
              <BarList rows={data.sources} empty="—" />
            </div>
            <div className="min-w-0">
              <h3 className="mb-3 text-sm font-medium text-gray-700">Ở đâu</h3>
              <BarList rows={data.places} empty="—" />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
