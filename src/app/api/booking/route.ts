import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import nodemailer from "nodemailer";
import { estimate, daysBetween, type Service, type TripType } from "@/features/dat-xe/estimate";
import {
  contactProblem,
  isIsoDate,
  isServiceCoordinate,
  isTime,
  MAX_POINTS,
} from "@/features/dat-xe/validate";
import { vehicleIds, type VehicleId } from "@/lib/i18n/routes";
import { bookingEmailHtml, bookingEmailText, escapeHtml, viDate } from "./email";
import { adminLeadUrl, createLead, markEmailSent, refererPath } from "@/lib/crm/leads"
import { leadVisitInfo } from "@/lib/visits/request";

/**
 * Booking requests from the /dat-xe wizard.
 *
 * Like /api/contact, the email goes to the staff inbox in Vietnamese and is
 * tagged [EN] when the visitor booked from an English page. The estimate is
 * recomputed here from the same function the page uses, so the inbox shows
 * the figure the visitor saw. Every visitor-typed value is HTML-escaped.
 */

type Point = {
  name: string;
  lat: number;
  lng: number;
  /** Schedule computed in the browser (src/features/dat-xe/itinerary.ts). */
  day: number | null;
  arrive: string;
  depart: string;
  stay: number;
  overnight: boolean;
  note: string;
};


const vehicleName: Record<VehicleId, string> = {
  "4-seat": "Xe 4 chỗ",
  "7-seat": "Xe 7 chỗ",
  "16-seat": "Xe 16 chỗ",
  "29-seat": "Xe 29 chỗ",
  "45-seat": "Xe 45 chỗ",
  limousine: "Limousine",
};


const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");



function bad(message: string) {
  return NextResponse.json({ success: false, message }, { status: 400 });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return bad("bad_json");
  }

  // Honeypot: a field real visitors never see. Pretend success to bots.
  if (str(body.website, 200)) {
    return NextResponse.json({ success: true });
  }

  const isEnglish = body.locale === "en";
  const tripType: TripType = body.tripType === "roundTrip" ? "roundTrip" : "oneWay";
  const startDate = body.startDate;
  const endDate = tripType === "roundTrip" ? body.endDate : body.startDate;
  const startTime = isTime(body.startTime) ? body.startTime : "";
  const passengers = Math.min(100, Math.max(1, Math.floor(Number(body.passengers) || 1)));
  const vehicle = vehicleIds.includes(body.vehicle as VehicleId) ? (body.vehicle as VehicleId) : null;
  const km = Number(body.km);
  const approximate = body.approximate === true;
  const detailed = body.mode === "detailed";
  const service: Service = body.service === "dropPick" && tripType === "roundTrip" ? "dropPick" : "withCar";
  const returnTime = isTime(body.returnTime) ? body.returnTime : "";
  const name = str(body.name, 100);
  const phone = str(body.phone, 30);
  const email = str(body.email, 120);
  const note = str(body.note, 2000);

  if (!isIsoDate(startDate) || !isIsoDate(endDate) || endDate < startDate) return bad("bad_dates");
  if (!vehicle) return bad("bad_vehicle");
  if (!Number.isFinite(km) || km <= 0 || km > 5000) return bad("bad_distance");
  if (!name) return bad("missing_name");
  const problem = contactProblem(phone, email);
  if (problem) return bad(`contact_${problem}`);

  const rawPoints = Array.isArray(body.points) ? body.points : [];
  const points: Point[] = rawPoints
    .slice(0, MAX_POINTS)
    .map((p) => p as Record<string, unknown>)
    .filter((p) => isServiceCoordinate(p.lat, p.lng))
    .map((p) => ({
      name: str(p.name, 160) || `${p.lat}, ${p.lng}`,
      lat: p.lat as number,
      lng: p.lng as number,
      day: Number.isInteger(p.day) && (p.day as number) >= 1 && (p.day as number) <= 60 ? (p.day as number) : null,
      arrive: isTime(p.arrive) ? p.arrive : "",
      depart: isTime(p.depart) ? p.depart : "",
      stay: Number.isFinite(p.stay) ? Math.max(0, Math.min(24 * 60, p.stay as number)) : 0,
      overnight: p.overnight === true,
      note: str(p.note, 200),
    }));
  const back = (body.back ?? null) as { day?: unknown; time?: unknown } | null;
  if (points.length < 2) return bad("bad_points");

  const days = daysBetween(startDate, endDate);
  const price = estimate({ vehicle, km, days, tripType, service: detailed ? "withCar" : service });
  const multiDayReturn = tripType === "roundTrip" && days > 1;

  const legs = tripType === "roundTrip" ? [...points, points[0]] : points;
  const mapsUrl = `https://www.google.com/maps/dir/${legs.map((p) => `${p.lat},${p.lng}`).join("/")}`;

  // Saved first: if the email fails, the request is still in /admin.
  let leadId: number | null = null;
  try {
    leadId = await createLead({
      source: "booking",
      locale: isEnglish ? "en" : "vi",
      name,
      phone,
      email,
      message: note,
      page: refererPath(request.headers.get("referer")),
      visit: leadVisitInfo(request),
      vehicle,
      passengers,
      startDate,
      startTime,
      endDate,
      days,
      km,
      priceLow: price.low,
      priceHigh: price.high,
      details: {
        tripType,
        mode: detailed ? "detailed" : "simple",
        service: !detailed && multiDayReturn ? service : null,
        returnTime: !detailed && multiDayReturn ? returnTime : "",
        approximate,
        dense: body.dense === "busy",
        stops: points,
        back: back
          ? { day: Number.isInteger(back.day) ? (back.day as number) : null, time: isTime(back.time) ? back.time : "" }
          : null,
        mapsUrl,
      },
    });
  } catch (error) {
    console.error("Booking save error:", error);
  }

  const emailData = {
    isEnglish,
    name,
    phone,
    email,
    roundTrip: tripType === "roundTrip",
    startDate,
    startTime,
    endDate,
    days,
    passengers,
    vehicle: vehicleName[vehicle],
    km,
    approximate,
    detailed,
    service: !detailed && multiDayReturn ? service : null,
    returnTime: !detailed && multiDayReturn ? returnTime : "",
    dense: body.dense === "busy",
    priceLow: price.low,
    priceHigh: price.high,
    stops: points,
    back: back
      ? { day: Number.isInteger(back.day) ? (back.day as number) : null, time: isTime(back.time) ? back.time : "" }
      : null,
    mapsUrl,
    note,
    receivedAt: new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }),
    adminUrl: leadId ? adminLeadUrl(leadId) : undefined,
  };
  const html = bookingEmailHtml(emailData);
  const text = bookingEmailText(emailData);

  const subject = `Đặt xe: ${name.replace(/[\r\n]/g, " ")} – ${vehicleName[vehicle]} – ${viDate(startDate)}${isEnglish ? " [EN]" : ""}`;

  // Local dev usually has no mail credentials (they live on the server). Rather
  // than fail, save the email as an HTML file so the flow can be tested.
  const mailConfigured = process.env.EMAIL_USER && process.env.EMAIL_PASS && process.env.ADMIN_EMAIL;
  if (!mailConfigured && process.env.NODE_ENV !== "production") {
    const dir = join(tmpdir(), "booking-previews");
    await mkdir(dir, { recursive: true });
    const file = join(dir, `${Date.now()}.html`);
    await writeFile(file, html.replace("<body", `<!-- ${escapeHtml(subject)} --><body`));
    console.warn(`[booking] Mail not configured; email preview saved to ${file}${leadId ? ` (lead #${leadId})` : ""}`);
    return NextResponse.json({ success: true, preview: true });
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.EMAIL_USER!, pass: process.env.EMAIL_PASS! },
    });
    await transporter.sendMail({
      from: process.env.EMAIL_USER!,
      to: process.env.ADMIN_EMAIL!,
      ...(email ? { replyTo: email } : {}),
      subject,
      html,
      text,
    });
    console.log(`Booking request (${vehicle}, ${km}km, ${days}d) [${isEnglish ? "en" : "vi"}] at ${new Date().toISOString()}`);
    if (leadId) await markEmailSent(leadId).catch(() => {});
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Booking email error:", error);
    // The request is safe in /admin, so the visitor's booking did go through.
    if (leadId) return NextResponse.json({ success: true });
    return NextResponse.json({ success: false, message: "send_failed" }, { status: 500 });
  }
}
