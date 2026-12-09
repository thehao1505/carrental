"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { normalizePhone } from "@/lib/crm/leads";

export type SaveState = { ok?: boolean; error?: string };

export async function saveCustomer(_prev: SaveState, form: FormData): Promise<SaveState> {
  await requireUser();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return { error: "Không tìm thấy khách." };
  const name = String(form.get("name") ?? "").trim().slice(0, 100);
  const rawPhone = String(form.get("phone") ?? "").trim();
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 120) || null;
  const note = String(form.get("note") ?? "").slice(0, 4000);
  if (!name) return { error: "Cần có tên khách." };
  if (rawPhone && !phone) return { error: "Số điện thoại không hợp lệ." };

  const db = await getDb();
  if (phone) {
    const [other] = await db.select({ id: schema.customers.id }).from(schema.customers).where(eq(schema.customers.phone, phone));
    if (other && other.id !== id) return { error: `Số này đã thuộc khách #${other.id}.` };
  }
  await db.update(schema.customers).set({ name, phone, email, note, updatedAt: new Date() }).where(eq(schema.customers.id, id));
  revalidatePath(`/admin/customers/${id}`);
  return { ok: true };
}
