// Dak Lak tour prices, read from /bang-gia (owner's rule, 2026-11-28: /bang-gia
// is the one source of prices). Used by the tours page, its SEO and llms.txt.
//
// The 1-day tour (museum, coffee village, Dray Nur, Ea Kao) is the "City tour +
// Thác Dray Nur" row; the 2- and 3-day tours are the "Tour Đắk Lắk" rows.

import { bangGia, type SeatColumn } from "@/features/bang-gia/prices";
import { formatNumber, type Locale } from "@/lib/i18n";

export const tourPrices = {
  oneDay: bangGia.routes.cityDrayNur,
  twoDays: bangGia.routes.tour2Days,
  threeDays: bangGia.routes.tour3Days,
};

export type TourLength = keyof typeof tourPrices;

const seats = [4, 7, 16] as const;

/** Cost per person with the vehicle full, to the nearest 1.000đ. */
export const perPerson = (tour: TourLength, c: SeatColumn) =>
  Math.round(tourPrices[tour][c] / seats[c] / 1000) * 1000;

/**
 * What a seat on a typical shared group tour costs per day. A market
 * comparison the page makes, not one of our prices.
 */
export const GROUP_TOUR_PER_PERSON = 1_200_000;

/** Saving per person for four people in a 4-seat car versus a group tour. */
export const groupSaving = Math.round((1 - perPerson("oneDay", 0) / GROUP_TOUR_PER_PERSON) * 100);

/** "1.100.000đ" / "1,100,000₫", as the tours copy writes prices. */
export const money = (n: number, locale: Locale) =>
  locale === "vi" ? `${formatNumber(n, locale)}đ` : `${formatNumber(n, locale)}₫`;

/** The tour price for a 4-seat car, the "from" price everywhere. */
export const tourFrom = (tour: TourLength, locale: Locale) => money(tourPrices[tour][0], locale);
