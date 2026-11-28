import type { Locale } from "@/lib/i18n/config";
import { carRentalSlugs, vehicleIds, type VehicleId } from "@/lib/i18n/routes";
import { carRentalVi } from "./car-rental";
import { carRentalEn } from "./car-rental.en";
import { testimonials } from "./testimonials";
import { testimonialsEn } from "./testimonials.en";
import type { CarRentalCopy } from "./types";

export * from "./testimonials";
export type { CarRentalCopy } from "./types";

export type CarRentalItem = CarRentalCopy & {
  id: VehicleId;
  slug: string;
  image: string;
};

/**
 * Vehicle copy per locale. Each table is `Record<VehicleId, CarRentalCopy>`, so
 * a vehicle missing from one language is a compile error rather than a page
 * that silently 404s in that locale.
 */
const carRentalCopy: Record<Locale, Record<VehicleId, CarRentalCopy>> = {
  vi: carRentalVi,
  en: carRentalEn,
};

/** Listing/hero image per vehicle — the same photo in every locale. */
const vehicleImage: Record<VehicleId, string> = {
  "4-seat": "/images/thue-xe-4-cho.webp",
  "7-seat": "/images/thue-xe-7-cho.webp",
  "16-seat": "/images/thue-xe-16-cho.webp",
  "29-seat": "/images/thue-xe-29-cho.webp",
  "45-seat": "/images/thue-xe-45-cho.webp",
  limousine: "/images/thue-xe-limousine.webp",
};

/** Daily price range per vehicle, read from /bang-gia; see ./vehicle-prices. */
export { dailyPriceVND } from "./vehicle-prices";

/**
 * Locale-scoped data accessors. Pages should use these rather than importing a
 * per-locale module directly, so adding a language only touches this file.
 */
export function getCarRentalData(locale: Locale): CarRentalItem[] {
  return vehicleIds.map((id) => ({
    id,
    slug: carRentalSlugs[id][locale],
    image: vehicleImage[id],
    ...carRentalCopy[locale][id],
  }));
}

const testimonialsByLocale: Record<Locale, typeof testimonials> = {
  vi: testimonials,
  en: testimonialsEn,
};

export function getTestimonials(locale: Locale) {
  return testimonialsByLocale[locale];
}
