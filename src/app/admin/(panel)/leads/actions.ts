"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { activityKinds, leadStatuses, type ActivityKind, type LeadStatus } from "@/db/schema";
import { requireUser } from "@/lib/admin/auth";
import { statusLabel, vnd } from "@/features/admin/format";

const id = (form: FormData) => {
  const n = Number(form.get("id"));
  if (!Number.isInteger(n) || n <= 0) throw new Error("bad id");
  return n;
};

/** Bound per button: setStatus.bind(null, leadId, status). */
export async function setStatus(leadId: number, status: LeadStatus) {
  const user = await requireUser();
  if (!Number.isInteger(leadId) || !leadStatuses.includes(status)) return;
  const db = await getDb();
  const [lead] = await db.select({ status: schema.leads.status }).from(schema.leads).where(eq(schema.leads.id, leadId));
  if (!lead || lead.status === status) return;
  await db.update(schema.leads).set({ status, updatedAt: new Date() }).where(eq(schema.leads.id, leadId));
  await db.insert(schema.leadActivities).values({
    leadId,
    userId: user.uid,
    kind: "status",
    body: `${statusLabel[lead.status]} → ${statusLabel[status]}`,
  });
  revalidatePath(`/admin/leads/${leadId}`);
}

export async function setQuote(form: FormData) {
  const user = await requireUser();
  const leadId = id(form);
  const raw = String(form.get("quotedPrice") ?? "").replace(/\D/g, "");
  const quotedPrice = raw ? Math.min(Number(raw), 2_000_000_000) : null;
  const db = await getDb();
  await db.update(schema.leads).set({ quotedPrice, updatedAt: new Date() }).where(eq(schema.leads.id, leadId));
  await db.insert(schema.leadActivities).values({
    leadId,
    userId: user.uid,
    kind: "quote",
    body: quotedPrice ? `Báo giá ${vnd(quotedPrice)}` : "Xóa giá đã báo",
  });
  revalidatePath(`/admin/leads/${leadId}`);
}

/** Bound per button: addActivity.bind(null, leadId, kind). */
export async function addActivity(leadId: number, kind: ActivityKind, form: FormData) {
  const user = await requireUser();
  if (!Number.isInteger(leadId)) return;
  const body = String(form.get("body") ?? "").trim().slice(0, 4000);
  if (!activityKinds.includes(kind) || kind === "status" || kind === "quote") return;
  if (!body && kind === "note") return;
  const db = await getDb();
  await db.insert(schema.leadActivities).values({ leadId, userId: user.uid, kind, body });
  await db.update(schema.leads).set({ updatedAt: new Date() }).where(eq(schema.leads.id, leadId));
  revalidatePath(`/admin/leads/${leadId}`);
}

export async function deleteLead(form: FormData) {
  await requireUser();
  const leadId = id(form);
  const db = await getDb();
  await db.delete(schema.leads).where(eq(schema.leads.id, leadId));
  redirect("/admin/leads");
}
