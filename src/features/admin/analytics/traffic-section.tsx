import { getDb } from "@/db";
import { dateOnly, visitSourceLabel } from "@/features/admin/format";
import { BarList } from "./bar-list";
import type { Row } from "./compute";
import { trafficReport } from "./traffic";

const pageName = (p: string) => (p === "/" ? "Trang chủ" : p === "/en" ? "Trang chủ (EN)" : p);

/**
 * Who came to the site in the period, from where, and which pages they landed
 * on from each source. Streams in under the lead numbers (see the Suspense in
 * the analytics page).
 */
export async function TrafficSection({ start, leadSources }: { start: number; leadSources: Row[] }) {
  const t = await trafficReport(await getDb(), start);

  return (
    <section aria-labelledby="traffic-h" className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="traffic-h" className="text-lg font-semibold">
          Khách vào web <span className="font-normal text-gray-500">· {t.visits.toLocaleString("vi-VN")} lượt</span>
        </h2>
        {t.countingSince && <p className="text-sm text-gray-500">Bắt đầu đếm từ {dateOnly(new Date(t.countingSince))}, chưa đủ cả kỳ.</p>}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <h3 className="mb-4 font-semibold">Đến từ đâu</h3>
          <BarList rows={t.sources} empty="Chưa có lượt vào nào." />
        </div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <h3 className="mb-1 font-semibold">Ở đâu</h3>
          <p className="mb-4 text-xs text-gray-500">Đoán từ IP. Khách dùng 4G hay bị tính về Hà Nội hoặc TP.HCM.</p>
          <BarList rows={t.places} empty="Chưa có lượt vào nào." />
        </div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <h3 className="mb-1 font-semibold">Đơn theo nguồn khách</h3>
          <p className="mb-4 text-xs text-gray-500">Kênh nào ra đơn thật, tính trên đơn gửi trong kỳ.</p>
          <BarList rows={leadSources} empty="Chưa có đơn nào ghi nhận nguồn." />
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 ring-1 ring-black/5">
        <h3 className="mb-1 font-semibold">Trang khách vào đầu tiên, và họ tìm thấy từ đâu</h3>
        <p className="mb-4 text-xs text-gray-500">12 trang có nhiều lượt vào nhất.</p>
        {t.landings.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">Chưa có lượt vào nào.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="text-xs text-gray-500">
                  <th className="pb-2 font-medium">Trang</th>
                  <th className="pb-2 text-right font-medium">Lượt vào</th>
                  <th className="pb-2 pl-6 font-medium">Nguồn</th>
                </tr>
              </thead>
              <tbody>
                {t.landings.map((l) => (
                  <tr key={l.landing} className="border-t border-gray-100 align-top">
                    <td className="max-w-[260px] truncate py-2 pr-3" title={l.landing}>
                      {pageName(l.landing)}
                    </td>
                    <td className="py-2 text-right tabular-nums">{l.total.toLocaleString("vi-VN")}</td>
                    <td className="py-2 pl-6">
                      <div className="flex flex-wrap gap-1.5">
                        {l.sources.slice(0, 4).map((s) => (
                          <span key={s.source} className="rounded bg-gray-50 px-1.5 py-0.5 text-xs text-gray-700 ring-1 ring-black/5">
                            {visitSourceLabel[s.source]} <span className="tabular-nums text-gray-500">{Math.round((s.n / l.total) * 100)}%</span>
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
