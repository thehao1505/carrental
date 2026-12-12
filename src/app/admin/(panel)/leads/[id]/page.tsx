import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, count, desc, eq, ne } from "drizzle-orm";
import { ExternalLink, MessageCircle, Phone } from "lucide-react";
import { getDb, schema } from "@/db";
import { leadStatuses } from "@/db/schema";
import { requireUser } from "@/lib/admin/auth";
import { dateTime, isoDay, phoneDigits, sourceLabel, statusLabel, vehicleLabel, visitSourceLabel, vnd } from "@/features/admin/format";
import { placeLabel } from "@/features/admin/analytics/traffic";
import { StatusBadge } from "@/features/admin/status-badge";
import { ConfirmButton } from "@/features/admin/confirm-button";
import { addActivity, deleteLead, setQuote, setStatus } from "../actions";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Đơn #${(await params).id}` };
}

const activityLabel: Record<string, string> = {
  note: "Ghi chú",
  call: "Đã gọi",
  zalo: "Đã nhắn Zalo",
  status: "Trạng thái",
  quote: "Báo giá",
};

export default async function LeadPage({ params }: Props) {
  await requireUser();
  const leadId = Number((await params).id);
  if (!Number.isInteger(leadId)) notFound();

  const db = await getDb();
  const { leads, leadActivities, users, customers } = schema;
  const [lead] = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
  if (!lead) notFound();

  const [activities, customer, sameIp] = await Promise.all([
    db
      .select({ a: leadActivities, userName: users.name })
      .from(leadActivities)
      .leftJoin(users, eq(users.id, leadActivities.userId))
      .where(eq(leadActivities.leadId, leadId))
      .orderBy(desc(leadActivities.createdAt)),
    lead.customerId
      ? db.select().from(customers).where(eq(customers.id, lead.customerId)).then((r) => r[0])
      : Promise.resolve(undefined),
    // Other requests from the same IP (IPs are cleared after 90 days). Many at
    // once usually means spam; a few can just be a shared 4G gateway.
    lead.ip
      ? db
          .select({ n: count() })
          .from(leads)
          .where(and(eq(leads.ip, lead.ip), ne(leads.id, lead.id)))
          .then((r) => r[0].n)
      : Promise.resolve(0),
  ]);
  const place = placeLabel(lead);
  const hasVisit = lead.visitSource || lead.ip || place;

  const d = lead.details;
  const digits = lead.phone ? phoneDigits(lead.phone) : "";
  const roundTrip = d.tripType === "roundTrip";

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link href="/admin/leads" className="text-sm text-gray-500 hover:text-gray-900">
          ← Đơn &amp; yêu cầu
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">
            #{lead.id} · {lead.name}
          </h1>
          <StatusBadge status={lead.status} />
          {lead.locale === "en" && (
            <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">Khách tiếng Anh, trả lời bằng tiếng Anh</span>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-500">
          {sourceLabel[lead.source]} · {dateTime(lead.createdAt)}
          {lead.page && <> · từ trang {lead.page}</>}
          {!lead.emailSent && <> · <span className="text-amber-700">chưa gửi được email</span></>}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {digits && (
          <>
            <a href={`tel:${digits}`} className="inline-flex items-center gap-2 rounded-lg bg-forest-500 px-4 py-2 text-sm font-semibold text-white">
              <Phone className="size-4" aria-hidden="true" /> Gọi {lead.phone}
            </a>
            <a
              href={`https://zalo.me/${digits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold ring-1 ring-black/10"
            >
              <MessageCircle className="size-4" aria-hidden="true" /> Zalo
            </a>
          </>
        )}
        {lead.email && (
          <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold ring-1 ring-black/10">
            {lead.email}
          </a>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          {lead.source === "booking" && (
            <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
              <h2 className="mb-3 font-semibold">Chuyến đi</h2>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
                <Item label="Loại xe" value={vehicleLabel[lead.vehicle ?? ""] ?? lead.vehicle ?? "—"} />
                <Item label="Số khách" value={String(lead.passengers ?? "—")} />
                <Item label="Loại chuyến" value={roundTrip ? "Khứ hồi" : "Một chiều"} />
                <Item label="Ngày đi" value={`${isoDay(lead.startDate)}${lead.startTime ? ` ${lead.startTime}` : ""}`} />
                {roundTrip && <Item label="Ngày về" value={`${isoDay(lead.endDate)} (${lead.days} ngày)`} />}
                <Item label="Quãng đường" value={`${lead.km ?? "?"} km${d.approximate ? " (ước lượng)" : ""}`} />
                <Item label="Giá ước tính" value={`${vnd(lead.priceLow)} – ${vnd(lead.priceHigh)}`} />
                {d.service && <Item label="Xe" value={d.service === "dropPick" ? "Đưa đi, đón về" : "Đi theo đoàn"} />}
                {d.returnTime && <Item label="Giờ về" value={d.returnTime} />}
              </dl>
              {d.dense && <p className="mt-3 text-sm text-amber-800">Lưu ý: lịch trình khá dày so với số ngày.</p>}

              {d.stops && d.stops.length > 0 && (
                <>
                  <h3 className="mb-2 mt-5 text-sm font-semibold text-gray-700">Lộ trình</h3>
                  <ol className="space-y-1.5 text-sm">
                    {d.stops.map((s, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="w-16 shrink-0 text-gray-500">
                          {d.mode === "detailed" && s.day ? `N${s.day} ` : ""}
                          {d.mode === "detailed" ? s.arrive : `${i + 1}.`}
                        </span>
                        <span>
                          {i === 0 && "Đón tại "}
                          {s.name}
                          {s.overnight && <span className="text-gray-500"> (nghỉ đêm)</span>}
                          {s.note && <span className="text-gray-500"> – {s.note}</span>}
                        </span>
                      </li>
                    ))}
                    {roundTrip && (
                      <li className="flex gap-2">
                        <span className="w-16 shrink-0 text-gray-500">{d.back?.time ?? ""}</span>
                        <span>Về lại điểm đón</span>
                      </li>
                    )}
                  </ol>
                  {d.mapsUrl && (
                    <a href={d.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm text-forest-600 hover:underline">
                      Mở trên Google Maps <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  )}
                </>
              )}
            </section>
          )}

          {lead.message && (
            <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
              <h2 className="mb-2 font-semibold">{lead.source === "booking" ? "Khách ghi chú" : "Nội dung"}</h2>
              <p className="whitespace-pre-wrap text-sm text-gray-800">{lead.message}</p>
            </section>
          )}

          <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
            <h2 className="mb-3 font-semibold">Nhật ký</h2>
            <form action={addActivity.bind(null, lead.id, "note")} className="mb-4 space-y-2">
              <textarea name="body" rows={2} placeholder="Ghi chú: đã gọi, khách hẹn gọi lại…" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <div className="flex flex-wrap gap-2">
                <button className="rounded-lg bg-forest-500 px-3 py-1.5 text-sm font-medium text-white">
                  Lưu ghi chú
                </button>
                <button formAction={addActivity.bind(null, lead.id, "call")} className="rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-black/10">
                  + Đã gọi
                </button>
                <button formAction={addActivity.bind(null, lead.id, "zalo")} className="rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-black/10">
                  + Đã nhắn Zalo
                </button>
              </div>
            </form>
            {activities.length === 0 ? (
              <p className="text-sm text-gray-500">Chưa có hoạt động nào.</p>
            ) : (
              <ul className="space-y-3">
                {activities.map(({ a, userName }) => (
                  <li key={a.id} className="border-l-2 border-gray-200 pl-3 text-sm">
                    <p className="text-xs text-gray-500">
                      {activityLabel[a.kind]} · {userName ?? "—"} · {dateTime(a.createdAt)}
                    </p>
                    {a.body && <p className="whitespace-pre-wrap text-gray-800">{a.body}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
            <h2 className="mb-3 font-semibold">Trạng thái</h2>
            <form className="grid grid-cols-2 gap-2">
              {leadStatuses.map((s) => (
                <button
                  key={s}
                  formAction={setStatus.bind(null, lead.id, s)}
                  aria-pressed={lead.status === s}
                  className={`rounded-lg px-2 py-1.5 text-sm ${lead.status === s ? "bg-forest-500 font-semibold text-white" : "bg-gray-50 text-gray-700 hover:bg-gray-100"}`}
                >
                  {statusLabel[s]}
                </button>
              ))}
            </form>
          </section>

          <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
            <h2 className="mb-3 font-semibold">Giá đã báo khách</h2>
            <form action={setQuote} className="flex gap-2">
              <input type="hidden" name="id" value={lead.id} />
              <input
                name="quotedPrice"
                inputMode="numeric"
                defaultValue={lead.quotedPrice ? lead.quotedPrice.toLocaleString("vi-VN") : ""}
                placeholder="VD: 2.500.000"
                className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              />
              <button className="rounded-lg bg-forest-500 px-3 py-1.5 text-sm font-medium text-white">Lưu</button>
            </form>
          </section>

          {hasVisit && (
            <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
              <h2 className="mb-3 font-semibold">Khách đến từ</h2>
              <dl className="space-y-2 text-sm">
                {lead.visitSource && (
                  <VisitItem label="Nguồn">
                    {visitSourceLabel[lead.visitSource]}
                    {lead.visitRefHost && lead.visitSource !== "direct" && <span className="text-gray-500"> · {lead.visitRefHost}</span>}
                  </VisitItem>
                )}
                {lead.visitCampaign && <VisitItem label="Chiến dịch">{lead.visitCampaign}</VisitItem>}
                {lead.visitLanding && <VisitItem label="Vào web ở trang">{lead.visitLanding}</VisitItem>}
                {place && (
                  <VisitItem label="Vị trí (đoán từ IP)">
                    {place}
                    {lead.region && lead.country === "VN" && <span className="text-gray-500"> · mã vùng {lead.region}</span>}
                  </VisitItem>
                )}
                {lead.ip && (
                  <VisitItem label="IP">
                    <span className="font-mono text-xs">{lead.ip}</span>
                    {sameIp > 0 && (
                      <span className={`ml-2 rounded px-1.5 py-0.5 text-xs ${sameIp >= 3 ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900"}`}>
                        {sameIp} đơn khác cùng IP
                      </span>
                    )}
                  </VisitItem>
                )}
              </dl>
              {lead.ip && <p className="mt-3 text-xs text-gray-500">IP tự xóa sau 90 ngày.</p>}
            </section>
          )}

          {customer && (
            <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
              <h2 className="mb-1 font-semibold">Khách hàng</h2>
              <Link href={`/admin/customers/${customer.id}`} className="text-sm text-forest-600 hover:underline">
                {customer.name} · xem lịch sử →
              </Link>
            </section>
          )}

          <form action={deleteLead}>
            <input type="hidden" name="id" value={lead.id} />
            <ConfirmButton message="Xóa đơn này? Không thể hoàn tác." className="text-sm text-red-700 hover:underline">
              Xóa đơn (spam)
            </ConfirmButton>
          </form>
        </div>
      </div>
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function VisitItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}
