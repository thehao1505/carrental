import type { ContactKind } from "@/db/schema";
import { dateOnly } from "@/features/admin/format";
import { BarList } from "./bar-list";
import type { ContactReport } from "./contact-clicks";
import { StatTile, type Delta } from "./stat-tile";

const kinds: { key: ContactKind; label: string; short: string; hint: string }[] = [
  { key: "call", label: "Bấm gọi điện", short: "Gọi", hint: "Nút gọi, số điện thoại có link" },
  { key: "zalo", label: "Bấm nhắn Zalo", short: "Zalo", hint: "Mở zalo.me" },
  { key: "copy", label: "Sao chép số", short: "Chép số", hint: "Nút sao chép, hoặc khách tự bôi đen chép" },
];

const pageName = (p: string) => (p === "/" ? "Trang chủ" : p === "/en" ? "Trang chủ (EN)" : p);

/**
 * Taps on Call, Zalo and copy-the-number in the period: the closest thing to
 * a phone lead the site can see, since calls and Zalo chats happen off-site.
 */
export function ContactSection({ r, visits, change }: {
  r: ContactReport;
  /** Visits in the same period, for the tap rate. */
  visits: number;
  change: (now: number, before: number | null) => Delta | null;
}) {
  const vi = (n: number) => n.toLocaleString("vi-VN");
  return (
    <section aria-labelledby="contact-h" className="space-y-5">
      <div>
        <h2 id="contact-h" className="text-lg font-semibold">
          Khách bấm liên hệ <span className="font-normal text-gray-500">· {vi(r.total)} lượt bấm</span>
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Không tính máy của nhân viên đã đăng nhập admin.
          {r.countingSince && <> Bắt đầu đếm từ {dateOnly(new Date(r.countingSince))}, chưa đủ cả kỳ.</>}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kinds.map((k) => (
          <StatTile key={k.key} label={k.label} value={vi(r.byKind[k.key])} delta={change(r.byKind[k.key], r.prevByKind?.[k.key] ?? null)} hint={k.hint} />
        ))}
        <StatTile
          label="Tỉ lệ khách bấm"
          value={visits ? `${((r.visitsWithTap / visits) * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%` : "—"}
          hint={visits ? `${vi(r.visitsWithTap)} / ${vi(visits)} lượt vào có bấm ít nhất 1 nút` : undefined}
        />
      </div>

      <div className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
        <h3 className="mb-1 font-semibold">Bấm ở trang nào</h3>
        <p className="mb-4 text-xs text-gray-500">12 trang có nhiều lượt bấm nhất.</p>
        {r.pages.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">Chưa có lượt bấm nào.</p>
        ) : (
          <table className="w-full table-fixed text-sm">
            <thead>
              <tr className="text-xs font-medium text-gray-500">
                <th scope="col" className="pb-2 text-left font-medium">Trang</th>
                {kinds.map((k) => (
                  <th key={k.key} scope="col" className="w-14 pb-2 text-right font-medium sm:w-20">
                    {k.short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.pages.map((p) => (
                <tr key={p.path} className="border-t border-gray-100">
                  <td className="truncate py-2.5 pr-3" title={p.path}>
                    {pageName(p.path)}
                  </td>
                  {kinds.map((k) => (
                    <td key={k.key} className={`py-2.5 text-right tabular-nums ${p[k.key] ? "text-gray-900" : "text-gray-300"}`}>
                      {vi(p[k.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
          <h3 className="mb-1 font-semibold">Bấm nút ở vị trí nào</h3>
          <p className="mb-4 text-xs text-gray-500">
            {r.total ? `${Math.round((r.mobile / r.total) * 100)}% lượt bấm từ điện thoại.` : "Nút nổi, đầu trang, chân trang hay nút trong bài."}
          </p>
          <BarList rows={r.placements} empty="Chưa có lượt bấm nào." />
        </div>
        <div className="rounded-xl bg-white p-4 ring-1 ring-black/5 sm:p-5">
          <h3 className="mb-1 font-semibold">Người bấm đến từ đâu</h3>
          <p className="mb-4 text-xs text-gray-500">Nguồn của lượt vào có lượt bấm.</p>
          <BarList rows={r.sources} empty="Chưa có lượt bấm nào." />
        </div>
      </div>
    </section>
  );
}
