import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { LeadDetails, LeadSource } from "@/db/schema";
import type { LeadVisitInfo } from "@/lib/visits/request";

/**
 * Writes a website enquiry into the CRM: finds or creates the customer (by
 * phone, then by email), then adds the lead. Called by /api/booking and
 * /api/contact before they send the staff email, so a failed email never
 * loses a request.
 */

/** Vietnamese phone numbers to one form: digits only, leading 0. Null if it isn't a phone number. */
export function normalizePhone(raw: string): string | null {
  let digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+84")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("84") && digits.length >= 11) digits = "0" + digits.slice(2);
  digits = digits.replace(/\D/g, "");
  return digits.length >= 9 && digits.length <= 12 ? digits : null;
}

export type NewLead = {
  source: LeadSource;
  locale: string;
  name: string;
  phone: string;
  email: string;
  message?: string;
  page?: string;
  vehicle?: string | null;
  passengers?: number | null;
  startDate?: string | null;
  startTime?: string | null;
  endDate?: string | null;
  days?: number | null;
  km?: number | null;
  priceLow?: number | null;
  priceHigh?: number | null;
  details?: LeadDetails;
  /** IP, location and traffic source of the visitor who sent the form. */
  visit?: LeadVisitInfo;
};

export async function createLead(input: NewLead): Promise<number> {
  const db = await getDb();
  const { customers, leads } = schema;
  const phone = normalizePhone(input.phone);
  const email = input.email.trim().toLowerCase() || null;

  let customerId: number | null = null;
  if (phone) {
    const [c] = await db.select({ id: customers.id }).from(customers).where(eq(customers.phone, phone)).limit(1);
    customerId = c?.id ?? null;
  }
  if (!customerId && email) {
    const [c] = await db.select({ id: customers.id }).from(customers).where(eq(customers.email, email)).limit(1);
    customerId = c?.id ?? null;
  }
  if (customerId) {
    // Fill in what the customer row was missing; never overwrite staff edits.
    const [c] = await db.select().from(customers).where(eq(customers.id, customerId)).limit(1);
    if (c && ((!c.phone && phone) || (!c.email && email))) {
      await db
        .update(customers)
        .set({ phone: c.phone ?? phone, email: c.email ?? email, updatedAt: new Date() })
        .where(eq(customers.id, customerId));
    }
  } else if (phone || email) {
    const [c] = await db
      .insert(customers)
      .values({ name: input.name, phone, email, locale: input.locale })
      .onConflictDoNothing()
      .returning({ id: customers.id });
    customerId = c?.id ?? null;
    if (!customerId && phone) {
      const [again] = await db.select({ id: customers.id }).from(customers).where(eq(customers.phone, phone)).limit(1);
      customerId = again?.id ?? null;
    }
  }

  const [lead] = await db
    .insert(leads)
    .values({
      customerId,
      source: input.source,
      locale: input.locale,
      name: input.name,
      phone: phone ?? input.phone,
      email: email ?? "",
      message: input.message ?? "",
      page: input.page ?? "",
      vehicle: input.vehicle ?? null,
      passengers: input.passengers ?? null,
      startDate: input.startDate ?? null,
      startTime: input.startTime || null,
      endDate: input.endDate ?? null,
      days: input.days ?? null,
      km: input.km != null ? Math.round(input.km) : null,
      priceLow: input.priceLow ?? null,
      priceHigh: input.priceHigh ?? null,
      details: input.details ?? {},
      ...input.visit,
    })
    .returning({ id: leads.id });
  return lead.id;
}

export async function markEmailSent(id: number) {
  const db = await getDb();
  await db.update(schema.leads).set({ emailSent: true }).where(eq(schema.leads.id, id));
}

/** Path of the page a form was sent from, from the Referer header. */
export function refererPath(referer: string | null): string {
  if (!referer) return "";
  try {
    return new URL(referer).pathname.slice(0, 200);
  } catch {
    return "";
  }
}

export const adminLeadUrl = (id: number) => `https://www.dvdldaiduong.com/admin/leads/${id}`;
