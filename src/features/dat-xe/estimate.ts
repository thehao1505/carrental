// Price estimate for the booking wizard (/dat-xe).
//
// Owner's rule (2026-11-28): /bang-gia is the one source of prices. Every rate
// and floor below is read from src/features/bang-gia, so a price change there
// moves the estimate too. Nothing here is a new price; it is the published
// per-km table plus the published trips used as minimums:
//
// - 4/7/16 seats: the per-km table (one way or return, tier by charged km).
//   Minimums: a one-way trip costs at least the airport → city transfer, a
//   same-day return at least the cheapest half-day trip (Dray Nur / Buôn Đôn /
//   Hồ Lắk), a multi-day hire at least the 2-day / 3-day Đắk Lắk tour per day
//   (same floor as the Tây Nguyên page, routes-data.ts).
// - 29/45 seats: the coach per-km rate. Minimums: the coach airport transfer
//   one way, the "from" day price per day otherwise.
// - Limousine: not on /bang-gia. Owner's rule (2026-12-07): price it a little
//   above the 16-seat van, so the 16-seat figure × LIMOUSINE_FACTOR.
//
// The result is a range (±10% around the computed figure, rounded to 50.000đ):
// it is an estimate, and the page says staff confirm the real price.

import { bangGia, halfDayRows, span, type SeatColumn } from "@/features/bang-gia/prices";
import type { VehicleId } from "@/lib/i18n/routes";

export type TripType = "oneWay" | "roundTrip";

/**
 * On a multi-day return trip: the car and driver stay with the group
 * ("withCar"), or the car drops them off and comes back for them on the return
 * day ("dropPick", priced as two one-way trips).
 */
export type Service = "withCar" | "dropPick";

export type EstimateInput = {
  vehicle: VehicleId;
  /** Charged road distance: the whole loop for a return trip. */
  km: number;
  /** Calendar days the vehicle is booked, at least 1. */
  days: number;
  tripType: TripType;
  service?: Service;
};

export type Estimate = { low: number; high: number };

const seatColumn: Partial<Record<VehicleId, SeatColumn>> = {
  "4-seat": 0,
  "7-seat": 1,
  "16-seat": 2,
};
const coachColumn: Partial<Record<VehicleId, 0 | 1>> = { "29-seat": 0, "45-seat": 1 };

/** Passengers each vehicle carries (driver excluded). Used only for a hint. */
export const vehicleCapacity: Record<VehicleId, number> = {
  "4-seat": 4,
  "7-seat": 6,
  "16-seat": 15,
  "29-seat": 28,
  "45-seat": 44,
  limousine: 9,
};

/** The smallest regular vehicle that seats `passengers`. */
export function suggestVehicle(passengers: number): VehicleId {
  const order: VehicleId[] = ["4-seat", "7-seat", "16-seat", "29-seat", "45-seat"];
  return order.find((id) => vehicleCapacity[id] >= passengers) ?? "45-seat";
}

/** Limousine vs 16-seat van (owner, 2026-12-07: "a little dearer"). */
const LIMOUSINE_FACTOR = 1.15;

const round50k = (n: number) => Math.max(50_000, Math.round(n / 50_000) * 50_000);

function tier(km: number) {
  if (km <= 50) return "upTo50" as const;
  if (km <= 100) return "upTo100" as const;
  return "over100" as const;
}

/** 2-day / 3-day Đắk Lắk tour price per day, times the days booked. */
function dayFloor(days: number, c: SeatColumn): number {
  return days <= 2
    ? (bangGia.routes.tour2Days[c] / 2) * days
    : (bangGia.routes.tour3Days[c] / 3) * days;
}

function centre(input: EstimateInput): number | null {
  const { vehicle, km, days, tripType } = input;
  if (vehicle === "limousine") {
    const van = centre({ ...input, vehicle: "16-seat" });
    return van === null ? null : van * LIMOUSINE_FACTOR;
  }
  const c = seatColumn[vehicle];
  if (c !== undefined) {
    const rates = tripType === "oneWay" ? bangGia.perKm.oneWay : bangGia.perKm.return;
    const byKm = km * rates[tier(km)][c];
    const floor =
      days >= 2
        ? dayFloor(days, c)
        : tripType === "oneWay"
          ? bangGia.airport.city[c]
          : span(halfDayRows, c).low;
    return Math.max(byKm, floor);
  }
  const k = coachColumn[vehicle];
  if (k !== undefined) {
    const byKm = km * bangGia.coach.perKm[k];
    const floor =
      tripType === "oneWay" && days === 1
        ? bangGia.coach.airport[k]
        : bangGia.coach.dayFrom[k] * days;
    return Math.max(byKm, floor);
  }
  return null;
}

export function estimate(input: EstimateInput): Estimate {
  const days = Math.max(1, Math.floor(input.days));
  const km = Math.max(0, input.km);
  if (input.tripType === "roundTrip" && input.service === "dropPick") {
    // Two one-way trips, each about half the loop.
    const one = estimate({ vehicle: input.vehicle, km: km / 2, days: 1, tripType: "oneWay" });
    return { low: one.low * 2, high: one.high * 2 };
  }
  const mid = centre({ ...input, days, km }) ?? 0;
  return { low: round50k(mid * 0.9), high: round50k(mid * 1.1) };
}

/** Days between two YYYY-MM-DD dates, counting both ends. */
export function daysBetween(start: string, end: string): number {
  const a = Date.parse(`${start}T00:00:00Z`);
  const b = Date.parse(`${end}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return 1;
  return Math.round((b - a) / 86_400_000) + 1;
}


/** Straight-line distance in km, for when the road router can't be reached. */
export function haversineKm(a: [number, number], b: [number, number]): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
