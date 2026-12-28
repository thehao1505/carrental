import { getDb } from "@/db";
import { dateOnly, visitSourceLabel } from "@/features/admin/format";
import { BarList } from "./bar-list";
import { ChannelSplit } from "./channel-split";
import { HourHeatmap } from "./hour-heatmap";
import { TrendChart } from "./trend-chart";
import type { Bucket } from "./compute";
import { StatTile } from "./stat-tile";
import { trafficReport } from "./traffic";
import { contactReport } from "./contact-clicks";
import { ContactSection } from "./contact-section";

const chartTitle: Record<Bucket, string> = {
  hour: "Lượt vào theo giờ",
  day: "Lượt vào theo ngày",
  week: "Lượt vào theo tuần",
  month: "Lượt vào theo tháng",
};
const prevLabel: Record<Bucket, string> = {
  hour: "Hôm qua",
  day: "Kỳ trước",
  week: "Kỳ trước",
  month: "12 tháng trước đó",
};

/** "+12% so với …", or null when there is nothing fair to compare with. */
function change(now: number, before: number | null, against: string) {
  if (before === null) return null;
  if (before === 0) return now === 0 ? { text: `Bằng ${against}`, direction: "flat" as const, good: null } : null;
  const pct = Math.round(((now - before) / before) * 100);
  return {
    text: `${pct > 0 ? "+" : ""}${pct}% ${against}`,
    direction: pct > 0 ? ("up" as const) : pct < 0 ? ("down" as const) : ("flat" as const),
    good: pct === 0 ? null : pct > 0,
  };
}

const pageName = (p: string) => (p === "/" ? "Trang chủ" : p === "/en" ? "Trang chủ (EN)" : p);

/**
 * Who came to the site in the period, from where, and which pages they landed
 * on from each source. Streams in under the live panel (see the Suspense in
 * the analytics page).
 */
export async function TrafficSection({ start, end, label, bucket, against }: {
  start: number;
  end: number;
  label: string;
  bucket: Bucket;
  /** What the change is measured against: "so với hôm qua", "so với 30 ngày trước đó". */
  against: string;
}) {
  const db = await getDb();
  const [t, contact] = await Promise.all([trafficReport(db, start, end, bucket), contactReport(db, start, end)]);
  const vi = (n: number, digits = 0) => n.toLocaleString("vi-VN", { maximumFractionDigits: digits });
  const days = Math.max(1, Math.ceil((end - start) / 86_400_000));
  const hours = Math.max(1, Math.ceil((end - start) / 3_600_000));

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

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Lượt vào" value={vi(t.visits)} delta={change(t.visits, t.prevVisits, against)} />
        {bucket === "hour" ? (
          <StatTile label="Trung bình mỗi giờ" value={vi(t.visits / hours, 1)} hint={`${hours} giờ đã qua`} />
        ) : (
          <StatTile label="Trung bình mỗi ngày" value={vi(t.visits / days, 1)} hint={`${days} ngày`} />
        )}
        <StatTile label="Xem bằng điện thoại" value={t.visits ? `${Math.round((t.mobile / t.visits) * 100)}%` : "—"} hint={`${vi(t.mobile)} lượt`} />
        <StatTile label="Trang xem mỗi lượt" value={t.visits ? vi(t.pagesPerVisit, 1) : "—"} />
      </div>

      <div className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
        <h3 className="mb-3 font-semibold">{chartTitle[bucket]}</h3>
        {t.visits === 0 ? <p className="py-6 text-center text-sm text-gray-500">Chưa có lượt vào nào.</p> : <TrendChart points={t.series} prevLabel={prevLabel[bucket]} lastOpen={Date.now() - end < 60_000} />}
      </div>

      <ContactSection r={contact} visits={t.visits} change={(now, before) => change(now, before, against)} />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
          <h3 className="mb-1 font-semibold">Đến từ kênh nào</h3>
          <p className="mb-4 text-xs text-gray-500">11 nguồn gộp thành 5 kênh; dòng xám dưới mỗi kênh là từng nguồn.</p>
          <ChannelSplit rows={t.channels} />
        </div>
        <div className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
          <h3 className="mb-1 font-semibold">Ở đâu</h3>
          <p className="mb-4 text-xs text-gray-500">Đoán từ IP. Khách dùng 4G hay bị tính về Hà Nội hoặc TP.HCM.</p>
          <BarList rows={t.places} empty="Chưa có lượt vào nào." />
        </div>
      </div>

      {bucket !== "hour" && t.visits > 0 && (
        <div className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
          <h3 className="mb-1 font-semibold">Khách vào lúc nào</h3>
          <p className="mb-4 text-xs text-gray-500">Theo thứ trong tuần và giờ trong ngày, giờ Việt Nam. Ô càng đậm càng đông: nên có người trực điện thoại vào những giờ này.</p>
          <HourHeatmap heat={t.heat} />
        </div>
      )}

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
