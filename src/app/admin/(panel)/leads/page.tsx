import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { leadStatuses, type LeadStatus } from "@/db/schema";
import { requireUser } from "@/lib/admin/auth";
import { dateTime, isoDay, sourceLabel, statusLabel, vehicleLabel, vnd } from "@/features/admin/format";
import { StatusBadge } from "@/features/admin/status-badge";

export const metadata: Metadata = { title: "Đơn & yêu cầu" };

const PAGE_SIZE = 30;

type Props = { searchParams: Promise<{ status?: string; q?: string; page?: string }> };

export default async function LeadsPage({ searchParams }: Props) {
  await requireUser();
  const sp = await searchParams;
  const status = leadStatuses.includes(sp.status as LeadStatus) ? (sp.status as LeadStatus) : null;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const db = await getDb();
  const { leads } = schema;

  const filters: SQL[] = [];
  if (status) filters.push(eq(leads.status, status));
  if (q) {
    const like = `%${q}%`;
    const digits = q.replace(/\D/g, "");
    filters.push(
      or(ilike(leads.name, like), ilike(leads.email, like), ilike(leads.message, like), ...(digits.length >= 3 ? [ilike(leads.phone, `%${digits}%`)] : []))!,
    );
  }
  const where = filters.length ? and(...filters) : undefined;

  const [rows, [{ total }], byStatus] = await Promise.all([
    db
      .select()
      .from(leads)
      .where(where)
      .orderBy(desc(leads.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(leads).where(where),
    db.select({ status: leads.status, n: count() }).from(leads).groupBy(leads.status),
  ]);
  const counts = Object.fromEntries(byStatus.map((r) => [r.status, r.n])) as Partial<Record<LeadStatus, number>>;
  const all = byStatus.reduce((s, r) => s + r.n, 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (next: { status?: string | null; page?: number }) => {
    const params = new URLSearchParams();
    const st = next.status === undefined ? status : next.status;
    if (st) params.set("status", st);
    if (q) params.set("q", q);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const s = params.toString();
    return `/admin/leads${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Đơn &amp; yêu cầu</h1>
        <form className="flex gap-2" action="/admin/leads">
          {status && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Tìm tên, SĐT, email…"
            className="w-56 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-forest-500 px-3 py-2 text-sm font-medium text-white">Tìm</button>
        </form>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <Tab href={href({ status: null })} active={!status} label="Tất cả" n={all} />
        {leadStatuses.map((s) => (
          <Tab key={s} href={href({ status: s })} active={status === s} label={statusLabel[s]} n={counts[s] ?? 0} />
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-black/5">Không có đơn nào.</p>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl bg-white ring-1 ring-black/5">
          {rows.map((l) => (
            <li key={l.id}>
              <Link href={`/admin/leads/${l.id}`} className="flex flex-col gap-1 px-4 py-3 hover:bg-gray-50 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex items-center gap-2 sm:w-28 sm:shrink-0">
                  <StatusBadge status={l.status} />
                  {l.locale === "en" && <span className="rounded bg-gray-100 px-1.5 text-xs text-gray-600">EN</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {l.name} <span className="font-normal text-gray-500">· {l.phone || l.email}</span>
                  </p>
                  <p className="truncate text-sm text-gray-500">
                    {l.source === "booking"
                      ? `${vehicleLabel[l.vehicle ?? ""] ?? l.vehicle} · đi ${isoDay(l.startDate)} · ${l.km ?? "?"} km · ${l.quotedPrice ? `báo ${vnd(l.quotedPrice)}` : `${vnd(l.priceLow)}–${vnd(l.priceHigh)}`}`
                      : l.message || sourceLabel[l.source]}
                  </p>
                </div>
                <p className="text-xs text-gray-500 sm:w-32 sm:shrink-0 sm:text-right">{dateTime(l.createdAt)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          {page > 1 && (
            <Link href={href({ page: page - 1 })} className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-black/10">
              ← Trước
            </Link>
          )}
          <span className="text-gray-500">
            Trang {page}/{pages}
          </span>
          {page < pages && (
            <Link href={href({ page: page + 1 })} className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-black/10">
              Sau →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function Tab({ href, active, label, n }: { href: string; active: boolean; label: string; n: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${active ? "bg-forest-500 text-white" : "bg-white text-gray-700 ring-1 ring-black/10 hover:bg-gray-50"}`}
    >
      {label} <span className={active ? "text-white/70" : "text-gray-400"}>{n}</span>
    </Link>
  );
}
