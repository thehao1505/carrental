// Vehicle prices, read from the /bang-gia tables (src/features/bang-gia).
//
// Owner's rule (2026-11-28): /bang-gia is the one source of prices. Before this
// file, every vehicle page carried its own hand-typed price table and FAQ, and
// they disagreed with /bang-gia and with each other (a 45-seat coach was "from
// 3.5M" on the home page, "from 4.5M" in its title and "2.2M" in its FAQ).
//
// The limousine is not on /bang-gia, so its prices stay as the owner wrote them.

import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/format";
import type { VehicleId } from "@/lib/i18n/routes";
import { priceVaries } from "./price-note";
import {
  bangGia,
  cityPlusRows,
  halfDayRows,
  provinceRows,
  span,
  type SeatColumn,
} from "@/features/bang-gia/prices";

const seatColumn: Partial<Record<VehicleId, SeatColumn>> = {
  "4-seat": 0,
  "7-seat": 1,
  "16-seat": 2,
};
const coachColumn: Partial<Record<VehicleId, 0 | 1>> = { "29-seat": 0, "45-seat": 1 };

/**
 * Lowest and highest daily price per vehicle, used by the titles, meta
 * descriptions, TL;DRs, the Service schema offers, the home fleet table and
 * /llms-full.txt.
 *
 * 4–16 seats: from the one-day city tour to the dearest one-day city tour with
 * a sight. 29/45 seats: /bang-gia gives only a "from" day price, so the top of
 * the range is the owner's own figure.
 */
export const dailyPriceVND: Record<VehicleId, { low: number; high: number }> = {
  "4-seat": carDay(0),
  "7-seat": carDay(1),
  "16-seat": carDay(2),
  "29-seat": { low: bangGia.coach.dayFrom[0], high: 5_500_000 },
  "45-seat": { low: bangGia.coach.dayFrom[1], high: 8_000_000 },
  limousine: { low: 1_800_000, high: 3_500_000 },
};

function carDay(c: SeatColumn) {
  return { low: bangGia.routes.cityTour[c], high: span(cityPlusRows, c).high };
}

/** "1.200.000" / "1,200,000": the bare number, as in the price tables. */
export const num = (n: number, locale: Locale) => formatNumber(n, locale);

/** "900.000 – 1.200.000", or one number when both ends match. */
export const numRange = (low: number, high: number, locale: Locale) =>
  low === high ? num(low, locale) : `${num(low, locale)} – ${num(high, locale)}`;

/** "1.200.000đ" / "1,200,000 VND", the wording each locale's copy uses. */
export const vnd = (n: number, locale: Locale) =>
  locale === "vi" ? `${num(n, locale)}đ` : `${num(n, locale)} VND`;

export const vndRange = (low: number, high: number, locale: Locale) =>
  locale === "vi" ? `${numRange(low, high, locale)}đ` : `${numRange(low, high, locale)} VND`;

type Row = [label: string, price: string, note: string];

const copy = {
  vi: {
    head: ["Loại dịch vụ", "Giá (VNĐ)", "Ghi chú"],
    airport: ["Đón sân bay về trung tâm", "1 lượt, khoảng 12km"],
    halfDay: ["Nửa ngày, đi về trong ngày", "Thác Dray Nur, Buôn Đôn hoặc Hồ Lắk, khoảng 5 tiếng"],
    cityTour: ["City tour 1 ngày", "Khoảng 50km quanh Buôn Ma Thuột"],
    cityPlus: ["City tour kèm điểm tham quan", "Kèm thác Dray Nur, Buôn Đôn hoặc Hồ Lắk"],
    province: ["Đi tỉnh 1 chiều", "Gia Nghĩa, Pleiku, Nha Trang, Đà Lạt, TP. Hồ Chí Minh"],
    coachAirport: ["Đón tiễn sân bay", "Sân bay – trung tâm thành phố"],
    coachKm: ["Theo km nội thành", "Tính theo quãng đường thực tế"],
    coachDay: ["Thuê trọn gói 1 ngày", "Tùy lộ trình"],
    coachLong: ["Đi tỉnh, hợp đồng theo tháng hoặc quý", "Theo hành trình"],
    perKm: "/km",
    from: "Từ ",
    quote: "Liên hệ báo giá",
    note: "Giá theo <a href=\"/bang-gia\" class=\"text-forest-500 underline\">bảng giá chung</a>, đã gồm tài xế và xăng dầu. Chưa gồm phí cầu đường, bến bãi và VAT.",
  },
  en: {
    head: ["Service", "Price (VND)", "Notes"],
    airport: ["Airport to the city centre", "One way, about 12km"],
    halfDay: ["Half-day return trip", "Dray Nur Waterfall, Buon Don or Lak Lake, about 5 hours"],
    cityTour: ["One-day city tour", "About 50km around Buon Ma Thuot"],
    cityPlus: ["City tour plus a sight", "With Dray Nur, Buon Don or Lak Lake"],
    province: ["One way to another province", "Gia Nghia, Pleiku, Nha Trang, Da Lat, Ho Chi Minh City"],
    coachAirport: ["Airport transfer", "Airport to the city centre"],
    coachKm: ["Per km in the city", "Charged on the actual distance"],
    coachDay: ["Full-day hire", "Depending on the route"],
    coachLong: ["Out of province, monthly or quarterly contracts", "Quoted per itinerary"],
    perKm: "/km",
    from: "From ",
    quote: "Contact for a quote",
    note: "Prices from the <a href=\"/en/pricing\" class=\"text-forest-500 underline\">main price list</a>, driver and fuel included. Tolls, parking and VAT are extra.",
  },
} satisfies Record<Locale, unknown>;

function rows(id: VehicleId, locale: Locale): Row[] {
  const t = copy[locale];
  const c = seatColumn[id];
  if (c !== undefined) {
    const half = span(halfDayRows, c);
    const plus = span(cityPlusRows, c);
    const prov = span(provinceRows, c);
    return [
      [t.airport[0], num(bangGia.airport.city[c], locale), t.airport[1]],
      [t.halfDay[0], numRange(half.low, half.high, locale), t.halfDay[1]],
      [t.cityTour[0], num(bangGia.routes.cityTour[c], locale), t.cityTour[1]],
      [t.cityPlus[0], numRange(plus.low, plus.high, locale), t.cityPlus[1]],
      [t.province[0], numRange(prov.low, prov.high, locale), t.province[1]],
    ];
  }
  const k = coachColumn[id];
  if (k !== undefined) {
    return [
      [t.coachAirport[0], num(bangGia.coach.airport[k], locale), t.coachAirport[1]],
      [t.coachKm[0], `${num(bangGia.coach.perKm[k], locale)}${t.perKm}`, t.coachKm[1]],
      [t.coachDay[0], `${t.from}${num(bangGia.coach.dayFrom[k], locale)}`, t.coachDay[1]],
      [t.coachLong[0], t.quote, t.coachLong[1]],
    ];
  }
  throw new Error(`${id} is not on /bang-gia; keep its hand-written table`);
}

const cell = (text: string) => `<td class="px-4 py-2 border">${text}</td>`;

/** The price table on a vehicle detail page, for every vehicle on /bang-gia. */
export function vehiclePriceTable(id: VehicleId, locale: Locale): string {
  const t = copy[locale];
  const body = rows(id, locale)
    .map((r) => `<tr>${r.map(cell).join("")}</tr>`)
    .join("");
  return `<table class="table-auto w-full border border-gray-300 rounded-lg overflow-hidden">
            <thead class="bg-gray-100 text-left">
              <tr>${t.head.map((h) => `<th class="px-4 py-2 border">${h}</th>`).join("")}</tr>
            </thead>
            <tbody class="text-sm">${body}</tbody>
          </table>
          <p class="mt-2 text-xs text-gray-500">${t.note} ${priceVaries[locale]}</p>`;
}

const strong = (s: string) => `<strong>${s}</strong>`;
const priceLink =
  'Xem chi tiết tại <a href="/bang-gia" class="text-forest-500 underline">bảng giá thuê xe</a>.';

/** Answer to "how much per day?" in a vehicle's Vietnamese FAQ. */
export function dayPriceAnswer(id: VehicleId): string {
  const c = seatColumn[id];
  if (c !== undefined) {
    const plus = span(cityPlusRows, c);
    const prov = span(provinceRows, c);
    return `City tour 1 ngày (khoảng 50km) giá ${strong(vnd(bangGia.routes.cityTour[c], "vi"))}; kèm thác Dray Nur, Buôn Đôn hoặc Hồ Lắk ${strong(vndRange(plus.low, plus.high, "vi"))}. Đi tỉnh 1 chiều từ ${vnd(prov.low, "vi")} (Gia Nghĩa) đến ${vnd(prov.high, "vi")} (TP. Hồ Chí Minh). Giá đã gồm tài xế và xăng dầu. ${priceLink}`;
  }
  const k = coachColumn[id];
  if (k !== undefined) {
    return `Thuê trọn gói 1 ngày từ ${strong(vnd(bangGia.coach.dayFrom[k], "vi"))} tùy lộ trình. Đón tiễn sân bay ${vnd(bangGia.coach.airport[k], "vi")}, chạy nội thành ${vnd(bangGia.coach.perKm[k], "vi")}/km. Đi tỉnh báo giá theo hành trình. ${priceLink}`;
  }
  throw new Error(`${id} is not on /bang-gia`);
}

/** Answer to "can I hire it for a few hours?" for a 4–16 seat vehicle. */
export function halfDayAnswer(id: VehicleId): string {
  const c = seatColumn[id];
  if (c === undefined) throw new Error(`${id} has no half-day price on /bang-gia`);
  const half = span(halfDayRows, c);
  return `Có. Chuyến nửa ngày đi về (khoảng 5 tiếng) như thác Dray Nur, Buôn Đôn hoặc Hồ Lắk giá ${strong(vndRange(half.low, half.high, "vi"))}. Đón sân bay về trung tâm ${vnd(bangGia.airport.city[c], "vi")}/lượt. Chuyến ngắn khác tính theo km.`;
}
