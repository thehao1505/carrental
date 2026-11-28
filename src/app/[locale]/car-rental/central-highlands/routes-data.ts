// Routes and prices for the Central Highlands (Tây Nguyên) rental page.
//
// Every price here is derived from the /bang-gia tables in
// src/features/bang-gia/price-tables.ts, so a rate change there reaches this
// page without a second edit. Owner's instruction (2026-11-27): use the
// published prices, compute the rest, quote per day, and say on the page that
// real prices can move a little.
//
// Distances are road distances from OpenStreetMap (OSRM router, checked
// 2026-11-28 against published figures: Nha Trang 184–190km, Quy Nhơn ~270km,
// Tuy Hòa–Quy Nhơn ~96km). Rounded to 5km. Travel times are what a car with
// rest stops takes on these mountain roads, not the router's free-flow time.

import { priceTables } from "@/features/bang-gia/price-tables";
import type { PriceCell } from "@/features/bang-gia/price-format";

/** Columns in every price triple: 4-seat, 7-seat, 16-seat. */
export type Triple = [number, number, number];

function amount(cell: PriceCell | undefined, where: string): number {
  if (typeof cell === "number") return cell;
  throw new Error(`Highlands prices expected a flat amount at ${where}`);
}

function perKm(cell: PriceCell | undefined, where: string): number {
  if (cell && typeof cell === "object" && "perKm" in cell) return cell.perKm;
  throw new Error(`Highlands prices expected a per-km rate at ${where}`);
}

const triple = (row: PriceCell[] | undefined, read: typeof amount, where: string) =>
  [0, 1, 2].map((c) => read(row?.[c], `${where}[${c}]`)) as Triple;

// Table and row positions in price-tables.ts (see the comments there).
const AIRPORT = 0;
const PER_KM = 1;
const ROUTES = 2;

/** Over 100km, one way / return (rows 2 and 5 of the per-km table). */
const oneWayRate = triple(priceTables[PER_KM]?.[2], perKm, "perKm[2]");
const returnRate = triple(priceTables[PER_KM]?.[5], perKm, "perKm[5]");

/**
 * Lowest price per day for a multi-day hire, so a slow itinerary with short
 * driving days isn't priced below what the published tours charge: the
 * "Tour Đắk Lắk 2 ngày 1 đêm" and "3 ngày 2 đêm" rows, divided by their days.
 */
const twoDayTour = triple(priceTables[ROUTES]?.[8], amount, "routes[8]");
const threeDayTour = triple(priceTables[ROUTES]?.[9], amount, "routes[9]");
const dayFloor = (days: number): Triple =>
  [0, 1, 2].map((c) =>
    days <= 2 ? twoDayTour[c] * (days / 2) : threeDayTour[c] * (days / 3),
  ) as Triple;

const round100k = (n: number) => Math.round(n / 100_000) * 100_000;
const round50k = (n: number) => Math.round(n / 50_000) * 50_000;

const byKm = (km: number, rate: Triple): Triple =>
  rate.map((r) => round100k(km * r)) as Triple;

const atLeast = (price: Triple, floor: Triple): Triple =>
  price.map((p, c) => Math.max(p, round100k(floor[c]))) as Triple;

/** Price per day, for showing next to a multi-day total. */
export const perDay = (total: Triple, days: number): Triple =>
  total.map((t) => round50k(t / days)) as Triple;

export type RouteId =
  | "pleiku"
  | "giaNghia"
  | "nhaTrang"
  | "daLat"
  | "hcm"
  | "mangDen"
  | "quyNhon"
  | "tuyHoa";

export type HighlandsRoute = {
  id: RouteId;
  km: number;
  /** Hours with rest stops, as [low, high]. */
  hours: [number, number];
  oneWay: Triple;
  /** Taken from /bang-gia (true) or computed from the per-km rate (false). */
  published: boolean;
  /** Suggested days for a return trip; one-day returns are possible too. */
  returnDays: number;
  returnTrip: Triple;
};

function route(
  id: RouteId,
  km: number,
  hours: [number, number],
  publishedRow: number | null,
): HighlandsRoute {
  const oneWay =
    publishedRow === null
      ? byKm(km, oneWayRate)
      : triple(priceTables[ROUTES]?.[publishedRow], amount, `routes[${publishedRow}]`);
  // Up to ~130km each way is an easy same-day return; beyond that, two days.
  const returnDays = km <= 130 ? 1 : 2;
  const returnTrip = atLeast(byKm(km * 2, returnRate), returnDays > 1 ? dayFloor(returnDays) : [0, 0, 0]);
  return { id, km, hours, oneWay, published: publishedRow !== null, returnDays, returnTrip };
}

/** In page order: published routes first, then the computed ones. */
export const highlandsRoutes: HighlandsRoute[] = [
  route("pleiku", 180, [3.5, 4], 11),
  route("giaNghia", 125, [2.5, 3], 10),
  route("nhaTrang", 190, [3.5, 4], 12),
  route("daLat", 195, [4, 4.5], 13),
  route("hcm", 355, [7, 8], 14),
  route("mangDen", 280, [5.5, 6], null),
  route("quyNhon", 265, [5, 5.5], null),
  route("tuyHoa", 185, [3.5, 4], null),
];

export type AirportId = "pleiku" | "giaNghia" | "dakMil";

/** Pick-up at Buôn Ma Thuột airport straight to another province (A6). */
export const airportTransfers: { id: AirportId; km: number; price: Triple }[] = [
  { id: "pleiku", km: 180, price: triple(priceTables[AIRPORT]?.[9], amount, "airport[9]") },
  { id: "giaNghia", km: 135, price: triple(priceTables[AIRPORT]?.[8], amount, "airport[8]") },
  { id: "dakMil", km: 65, price: triple(priceTables[AIRPORT]?.[7], amount, "airport[7]") },
];

export type TourId = "highlands3" | "dalatNhaTrang4" | "coast4";

export type HighlandsTour = {
  id: TourId;
  days: number;
  /** Driving legs plus local sightseeing, rounded to 10km. */
  km: number;
  total: Triple;
};

function tour(id: TourId, days: number, legsKm: number[], sightseeingKm: number): HighlandsTour {
  const km = Math.round((legsKm.reduce((a, b) => a + b, 0) + sightseeingKm) / 10) * 10;
  return { id, days, km, total: atLeast(byKm(km, returnRate), dayFloor(days)) };
}

export const highlandsTours: HighlandsTour[] = [
  // BMT → Pleiku → Kon Tum → Măng Đen → BMT
  tour("highlands3", 3, [180, 47, 55, 280], 60),
  // BMT → Đà Lạt → Nha Trang → BMT
  tour("dalatNhaTrang4", 4, [195, 135, 190], 80),
  // BMT → Pleiku → Quy Nhơn → Tuy Hòa → BMT
  tour("coast4", 4, [180, 168, 97, 185], 70),
];

/** Cheapest and dearest prices on the page, for the Service schema offer. */
export function priceRange(): { low: number; high: number } {
  const all = [
    ...highlandsRoutes.flatMap((r) => [...r.oneWay, ...r.returnTrip]),
    ...highlandsTours.flatMap((t) => t.total),
  ];
  return { low: Math.min(...all), high: Math.max(...all) };
}
