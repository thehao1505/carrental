import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq, ilike, max, or } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { dateOnly } from "@/features/admin/format";

export const metadata: Metadata = { title: "Khách hàng" };

const PAGE_SIZE = 50;

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export default async function CustomersPage({ searchParams }: Props) {
  await requireUser();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const db = await getDb();
  const { customers, leads } = schema;

  const digits = q.replace(/\D/g, "");
  const where = q
    ? or(ilike(customers.name, `%${q}%`), ilike(customers.email, `%${q}%`), ...(digits.length >= 3 ? [ilike(customers.phone, `%${digits}%`)] : []))
    : undefined;

  const lastLead = max(leads.createdAt);
  const rows = await db
    .select({ c: customers, leadCount: count(leads.id), lastLead })
    .from(customers)
    .leftJoin(leads, eq(leads.customerId, customers.id))
    .where(where)
    .groupBy(customers.id)
    .orderBy(desc(lastLead), desc(customers.createdAt))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);
  const hasMore = rows.length > PAGE_SIZE;

  const pageHref = (p: number) => `/admin/customers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Khách hàng</h1>
        <form className="flex gap-2" action="/admin/customers">
          <input name="q" defaultValue={q} placeholder="Tìm tên, SĐT, email…" className="w-56 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm" />
          <button className="rounded-lg bg-forest-500 px-3 py-2 text-sm font-medium text-white">Tìm</button>
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-black/5">Chưa có khách hàng nào.</p>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl bg-white ring-1 ring-black/5">
          {rows.slice(0, PAGE_SIZE).map(({ c, leadCount, lastLead }) => (
            <li key={c.id}>
              <Link href={`/admin/customers/${c.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-gray-50">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.name}</p>
                  <p className="truncate text-sm text-gray-500">{[c.phone, c.email].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="text-right text-sm">
                  <p>{leadCount} đơn</p>
                  {lastLead && <p className="text-xs text-gray-500">gần nhất {dateOnly(lastLead)}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="flex justify-center gap-3 text-sm">
        {page > 1 && <Link href={pageHref(page - 1)} className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-black/10">← Trước</Link>}
        {hasMore && <Link href={pageHref(page + 1)} className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-black/10">Sau →</Link>}
      </div>
    </div>
  );
}
