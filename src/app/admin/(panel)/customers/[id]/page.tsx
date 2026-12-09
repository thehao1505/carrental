import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { dateTime, isoDay, phoneDigits, sourceLabel, vehicleLabel, vnd } from "@/features/admin/format";
import { StatusBadge } from "@/features/admin/status-badge";
import { CustomerForm } from "./customer-form";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Khách hàng" };

export default async function CustomerPage({ params }: Props) {
  await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const { customers, leads } = schema;
  const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
  if (!customer) notFound();
  const history = await db.select().from(leads).where(eq(leads.customerId, id)).orderBy(desc(leads.createdAt));
  const wonTotal = history
    .filter((l) => l.status === "won" || l.status === "done")
    .reduce((s, l) => s + (l.quotedPrice ?? 0), 0);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link href="/admin/customers" className="text-sm text-gray-500 hover:text-gray-900">
          ← Khách hàng
        </Link>
        <h1 className="mt-2 text-2xl font-bold">{customer.name}</h1>
        <p className="text-sm text-gray-500">
          Khách từ {dateTime(customer.createdAt)} · {history.length} đơn
          {wonTotal > 0 && <> · đã chốt {vnd(wonTotal)}</>}
        </p>
        {customer.phone && (
          <div className="mt-3 flex gap-2">
            <a href={`tel:${phoneDigits(customer.phone)}`} className="rounded-lg bg-forest-500 px-4 py-2 text-sm font-semibold text-white">
              Gọi {customer.phone}
            </a>
            <a href={`https://zalo.me/${phoneDigits(customer.phone)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold ring-1 ring-black/10">
              Zalo
            </a>
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="rounded-xl bg-white ring-1 ring-black/5">
          <h2 className="px-5 pt-5 font-semibold">Lịch sử đơn</h2>
          <ul className="mt-3 divide-y divide-gray-100">
            {history.map((l) => (
              <li key={l.id}>
                <Link href={`/admin/leads/${l.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50">
                  <StatusBadge status={l.status} />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate">
                      {l.source === "booking"
                        ? `${vehicleLabel[l.vehicle ?? ""] ?? l.vehicle} · đi ${isoDay(l.startDate)} · ${l.km ?? "?"} km`
                        : l.message || sourceLabel[l.source]}
                    </p>
                    <p className="text-xs text-gray-500">{dateTime(l.createdAt)}</p>
                  </div>
                  {l.quotedPrice != null && <span className="text-sm">{vnd(l.quotedPrice)}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <h2 className="mb-3 font-semibold">Thông tin</h2>
          <CustomerForm customer={customer} />
        </section>
      </div>
    </div>
  );
}
