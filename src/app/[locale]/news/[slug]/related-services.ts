import { carRentalPath, carRentalSlugs, path, type Locale } from "@/lib/i18n";

/**
 * The "Dịch vụ liên quan" / "Related services" links under every article.
 *
 * Blog posts are what earns links and visits, while the service pages are what
 * should rank for "thuê xe du lịch …". Each article therefore links to the two
 * or three service pages its topic leads to, with the target keyword in the
 * link text. In-body links written in the post editor are worth more and should still be
 * added; this block guarantees a baseline for every post, including new ones.
 *
 * Each locale has its own link text, matching what its pages rank for. This
 * lives beside the route and not in src/features because only articles use it.
 */
export type RelatedService = {
  href: string;
  /** Link text. Carries the keyword the target page ranks for. */
  label: string;
  blurb: string;
};

const vi = "vi" as const;
const en = "en" as const;

const servicesVi = {
  home: {
    href: path("home", vi) ?? "/",
    label: "Thuê xe du lịch Buôn Ma Thuột",
    blurb: "Xe 4–45 chỗ có tài xế, đón tận nơi 24/7.",
  },
  carRental: {
    href: path("carRental", vi) ?? "/",
    label: "Thuê xe Buôn Ma Thuột có tài xế",
    blurb: "Xem đủ các dòng xe 4, 7, 16, 29, 45 chỗ và limousine.",
  },
  travel: {
    href: path("carRentalTravel", vi) ?? "/",
    label: "Thuê xe du lịch Đắk Lắk",
    blurb: "Đi Buôn Đôn, Hồ Lắk, thác Dray Nur cùng tài xế bản địa.",
  },
  highlands: {
    href: path("carRentalHighlands", vi) ?? "/",
    label: "Thuê xe du lịch Tây Nguyên",
    blurb: "Đi Pleiku, Măng Đen, Đà Lạt, Nha Trang, có giá theo tuyến.",
  },
  airport: {
    href: path("carRentalAirport", vi) ?? "/",
    label: "Đón sân bay Buôn Ma Thuột",
    blurb: "Giá cố định 1 lượt, xe 4–45 chỗ, đón cả chuyến đêm.",
  },
  tours: {
    href: path("tours", vi) ?? "/",
    label: "Tour Đắk Lắk xe riêng",
    blurb: "Lịch trình 1–3 ngày, xe riêng có tài xế.",
  },
  pricing: {
    href: path("pricing", vi) ?? "/",
    label: "Bảng giá thuê xe du lịch",
    blurb: "Giá đón sân bay, theo tuyến và theo km, đã gồm xăng.",
  },
  corporate: {
    href: path("carRentalCorporate", vi) ?? "/",
    label: "Thuê xe doanh nghiệp Đắk Lắk",
    blurb: "Hợp đồng theo tháng, xuất hóa đơn VAT.",
  },
  sevenSeat: {
    href: carRentalPath(carRentalSlugs["7-seat"].vi, vi),
    label: "Thuê xe 7 chỗ Buôn Ma Thuột",
    blurb: "Innova, Fortuner, Xpander cho nhóm 4–7 người.",
  },
  sixteenSeat: {
    href: carRentalPath(carRentalSlugs["16-seat"].vi, vi),
    label: "Thuê xe 16 chỗ Buôn Ma Thuột",
    blurb: "Cho đoàn 10–16 người đi tour, liên tỉnh.",
  },
} satisfies Record<string, RelatedService>;

type ServiceKey = keyof typeof servicesVi;

const servicesEn: Record<ServiceKey, RelatedService> = {
  home: {
    href: path("home", en) ?? "/en",
    label: "Car rental with driver in Buon Ma Thuot",
    blurb: "4 to 45-seat vehicles with a driver, door-to-door pickup 24/7.",
  },
  carRental: {
    href: path("carRental", en) ?? "/en",
    label: "Buon Ma Thuot car rental service",
    blurb: "Every vehicle class: 4, 7, 16, 29, 45 seats and limousines.",
  },
  travel: {
    href: path("carRentalTravel", en) ?? "/en",
    label: "Dak Lak tourist car rental",
    blurb: "Buon Don, Lak Lake and Dray Nur with a local driver.",
  },
  highlands: {
    href: path("carRentalHighlands", en) ?? "/en",
    label: "Central Highlands car rental",
    blurb: "Pleiku, Mang Den, Da Lat and Nha Trang, priced per route.",
  },
  airport: {
    href: path("carRentalAirport", en) ?? "/en",
    label: "Buon Ma Thuot airport transfer",
    blurb: "Fixed one-way fares, 4–45 seats, late-night flights too.",
  },
  tours: {
    href: path("tours", en) ?? "/en",
    label: "Dak Lak private tours",
    blurb: "1 to 3-day itineraries with your own car and driver.",
  },
  pricing: {
    href: path("pricing", en) ?? "/en",
    label: "Car rental price list",
    blurb: "Airport, per-route and per-kilometre rates, fuel included.",
  },
  corporate: {
    href: path("carRentalCorporate", en) ?? "/en",
    label: "Corporate car rental in Dak Lak",
    blurb: "Monthly contracts with VAT invoices.",
  },
  sevenSeat: {
    href: carRentalPath(carRentalSlugs["7-seat"].en, en),
    label: "7-seat car rental in Buon Ma Thuot",
    blurb: "Innova, Fortuner or Xpander for groups of 4–7.",
  },
  sixteenSeat: {
    href: carRentalPath(carRentalSlugs["16-seat"].en, en),
    label: "16-seat car rental in Buon Ma Thuot",
    blurb: "For groups of 10–16 on tours and long routes.",
  },
};

const services: Record<Locale, Record<ServiceKey, RelatedService>> = { vi: servicesVi, en: servicesEn };

/** Every service page with its keyword link text, for the editor's link dialog. */
export const serviceLinks = (locale: Locale): RelatedService[] => Object.values(services[locale]);

/**
 * Topic rules, first match wins. Each is tested against the post's slug and
 * title (lower-cased), so a new post on a known topic is covered without
 * editing this file.
 */
const rules: { match: RegExp; services: ServiceKey[] }[] = [
  { match: /san-bay|sân bay|airport/, services: ["airport", "carRental", "pricing"] },
  { match: /cong-tac|công tác|doanh nghiệp|business|corporate/, services: ["corporate", "carRental", "pricing"] },
  { match: /7-cho|7 chỗ|7-seat|7 seat|seven-seat/, services: ["sevenSeat", "travel", "pricing"] },
  // Sightseeing, food and culture inside Dak Lak. Ahead of the inter-province
  // rule so "ẩm thực Tây Nguyên" stays a Dak Lak trip.
  {
    match: /dray-nur|buon-don|ho-lak|lak-lake|dia-diem|checkin|check-in|san-may|am-thuc|van-hoa|camping|food|culture|things-to-do/,
    services: ["travel", "tours", "pricing"],
  },
  {
    match: /da-lat|đà lạt|nha-trang|nha trang|pleiku|mang-?den|măng đen|kon-?tum|tay-nguyen|tây nguyên|central-highlands|central highlands|lien-tinh|liên tỉnh/,
    services: ["highlands", "sixteenSeat", "pricing"],
  },
  { match: /tour|lich-trinh|lịch trình|itinerary/, services: ["tours", "travel", "pricing"] },
  { match: /tiet-kiem|tiết kiệm|gia-|giá |bang-gia|price|cheap|budget|save/, services: ["pricing", "carRental", "home"] },
  { match: /thue-xe|thuê xe|tai-xe|tài xế|car-rental|car rental|driver/, services: ["home", "carRental", "pricing"] },
];

/** Default for sightseeing, food and culture posts. */
const fallback: ServiceKey[] = ["travel", "tours", "pricing"];

export function relatedServices(locale: Locale, slug: string, title = ""): RelatedService[] {
  const haystack = `${slug} ${title}`.toLowerCase();
  const keys = rules.find((r) => r.match.test(haystack))?.services ?? fallback;
  return keys.map((k) => services[locale][k]);
}
