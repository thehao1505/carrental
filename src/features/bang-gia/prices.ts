// Named reads of the /bang-gia price tables, for pages that quote those
// prices in their own words (vehicle pages, tours, the travel page, FAQs).
//
// Owner's rule (2026-11-28): /bang-gia is the one source of prices. Every other
// page reads its numbers from here instead of typing them out, so a price change
// in price-tables.ts reaches the whole site. Positions follow the row order in
// price-tables.ts and the dictionary's `pricing.tables[n].rows`.

import { priceTables } from "./price-tables";
import type { PriceCell } from "./price-format";

/** 4-seat, 7-seat and 16-seat columns. */
export type Triple = [number, number, number];
/** 29-seat and 45-seat coach columns. */
export type Pair = [number, number];

function value(cell: PriceCell | undefined, where: string): number {
  if (typeof cell === "number") return cell;
  if (cell && "perKm" in cell) return cell.perKm;
  if (cell && "from" in cell) return cell.from;
  throw new Error(`No price at ${where} in price-tables.ts`);
}

const row = (table: number, r: number): Triple =>
  [0, 1, 2].map((c) => value(priceTables[table]?.[r]?.[c], `[${table}][${r}][${c}]`)) as Triple;

const coachRow = (r: number): Pair =>
  [0, 1].map((c) => value(priceTables[3]?.[r]?.[c], `[3][${r}][${c}]`)) as Pair;

export const bangGia = {
  airport: {
    city: row(0, 0),
    buonDon: row(0, 5),
    eakar: row(0, 3),
    mdrak: row(0, 4),
    dakMil: row(0, 7),
    giaNghia: row(0, 8),
    pleiku: row(0, 9),
  },
  perKm: {
    oneWay: { upTo50: row(1, 0), upTo100: row(1, 1), over100: row(1, 2) },
    return: { upTo50: row(1, 3), upTo100: row(1, 4), over100: row(1, 5) },
  },
  routes: {
    cityTour: row(2, 1),
    drayNurReturn: row(2, 2),
    cityDrayNur: row(2, 3),
    buonDonReturn: row(2, 4),
    cityBuonDon: row(2, 5),
    lakReturn: row(2, 6),
    cityLak: row(2, 7),
    tour2Days: row(2, 8),
    tour3Days: row(2, 9),
    giaNghia: row(2, 10),
    pleiku: row(2, 11),
    nhaTrang: row(2, 12),
    daLat: row(2, 13),
    hcm: row(2, 14),
  },
  coach: { airport: coachRow(0), perKm: coachRow(1), dayFrom: coachRow(2) },
};

/** Every airport-transfer row, in table order (the airport page lists them all). */
export const airportRows: Triple[] = (priceTables[0] ?? []).map((_, r) => row(0, r));

/** Column of a 4/7/16-seat price. */
export type SeatColumn = 0 | 1 | 2;

const column = (rows: Triple[], c: SeatColumn) => rows.map((r) => r[c]);

/** Cheapest and dearest of several rows, in one column. */
export function span(rows: Triple[], c: SeatColumn): { low: number; high: number } {
  const values = column(rows, c);
  return { low: Math.min(...values), high: Math.max(...values) };
}

/** Half-day return trips of about 5 hours: Dray Nur, Buôn Đôn, Hồ Lắk. */
export const halfDayRows = [
  bangGia.routes.drayNurReturn,
  bangGia.routes.buonDonReturn,
  bangGia.routes.lakReturn,
];

/** A city tour plus one sight, a full day. */
export const cityPlusRows = [
  bangGia.routes.cityDrayNur,
  bangGia.routes.cityBuonDon,
  bangGia.routes.cityLak,
];

/** One-way trips to other provinces. */
export const provinceRows = [
  bangGia.routes.giaNghia,
  bangGia.routes.pleiku,
  bangGia.routes.nhaTrang,
  bangGia.routes.daLat,
  bangGia.routes.hcm,
];
