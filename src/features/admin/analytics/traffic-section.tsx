import { getDb } from "@/db";
import { dateOnly, visitSourceLabel } from "@/features/admin/format";
import { BarList } from "./bar-list";
import { trafficReport } from "./traffic";

const pageName = (p: string) => (p === "/" ? "Trang chủ" : p === "/en" ? "Trang chủ (EN)" : p);

/**
 * Who came to the site in the period, from where, and which pages they landed
 * on from each source. Streams in under the live panel (see the Suspense in
 * the analytics page).
 */
export async function TrafficSection({ start, end, label }: { start: number; end: number; label: string }) {
  const t = await trafficReport(await getDb(), start, end);

  return (
    <section aria-labelledby="traffic-h" className="space-y-5">
      <div>
        <h2 id="traffic-h" className="text-lg font-semibold">
          Khách vào web <span className="font-normal text-gray-500">· {t.visits.toLocaleString("vi-VN")} lượt</span>
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {label}
          {t.countingSince && <> · bắt đầu đếm từ {dateOnly(new Date(t.countingSince))}, chưa đủ cả kỳ</>}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
          <h3 className="mb-4 font-semibold">Đến từ đâu</h3>
          <BarList rows={t.sources} empty="Chưa có lượt vào nào." />
        </div>
        <div className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
          <h3 className="mb-1 font-semibold">Ở đâu</h3>
          <p className="mb-4 text-xs text-gray-500">Đoán từ IP. Khách dùng 4G hay bị tính về Hà Nội hoặc TP.HCM.</p>
          <BarList rows={t.places} empty="Chưa có lượt vào nào." />
        </div>
      </div>

      <div className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
        <h3 className="mb-1 font-semibold">Trang khách vào đầu tiên, và họ tìm thấy từ đâu</h3>
        <p className="mb-4 text-xs text-gray-500">12 trang có nhiều lượt vào nhất.</p>
        {t.landings.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">Chưa có lượt vào nào.</p>
        ) : (
          <>
            <div aria-hidden="true" className="hidden grid-cols-[minmax(0,2fr)_5rem_minmax(0,3fr)] gap-x-4 pb-2 text-xs font-medium text-gray-500 sm:grid">
              <span>Trang</span>
              <span className="text-right">Lượt vào</span>
              <span>Nguồn</span>
            </div>
            <ul>
              {t.landings.map((l) => (
                <li
                  key={l.landing}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1.5 border-t border-gray-100 py-2.5 text-sm sm:grid-cols-[minmax(0,2fr)_5rem_minmax(0,3fr)] sm:items-start"
                >
                  <span className="truncate" title={l.landing}>
                    {pageName(l.landing)}
                  </span>
                  <span className="text-right tabular-nums">
                    {l.total.toLocaleString("vi-VN")}
                    <span className="text-gray-500 sm:hidden"> lượt</span>
                  </span>
                  <div className="col-span-2 flex flex-wrap gap-1.5 sm:col-span-1">
                    {l.sources.slice(0, 4).map((s) => (
                      <span key={s.source} className="rounded bg-gray-50 px-1.5 py-0.5 text-xs text-gray-700 ring-1 ring-black/5">
                        {visitSourceLabel[s.source]} <span className="tabular-nums text-gray-500">{Math.round((s.n / l.total) * 100)}%</span>
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
