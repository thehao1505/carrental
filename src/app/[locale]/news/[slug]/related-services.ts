import { carRentalPath, carRentalSlugs, path } from "@/lib/i18n";

/**
 * The "Dịch vụ liên quan" links under every article.
 *
 * Blog posts are what earns links and visits, while the service pages are what
 * should rank for "thuê xe du lịch …". Each article therefore links to the two
 * or three service pages its topic leads to, with the target keyword in the
 * link text. In-body links written in the post editor are worth more and should still be
 * added; this block guarantees a baseline for every post, including new ones.
 *
 * Article bodies are Vietnamese-only (see content.vi.tsx), so these are too,
 * which is why this lives beside the route and not in src/features.
 */
export type RelatedService = {
  href: string;
  /** Link text. Carries the keyword the target page ranks for. */
  label: string;
  blurb: string;
};

const vi = "vi" as const;

const services = {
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

type ServiceKey = keyof typeof services;

/** Every service page with its keyword link text, for the editor's link dialog. */
export const serviceLinks: RelatedService[] = Object.values(services);

/**
 * Topic rules, first match wins. Each is tested against the post's slug and
 * title (lower-cased), so a new post on a known topic is covered without
 * editing this file.
 */
const rules: { match: RegExp; services: ServiceKey[] }[] = [
  { match: /san-bay|sân bay/, services: ["airport", "carRental", "pricing"] },
  { match: /cong-tac|công tác|doanh nghiệp/, services: ["corporate", "carRental", "pricing"] },
  { match: /7-cho|7 chỗ/, services: ["sevenSeat", "travel", "pricing"] },
  // Sightseeing, food and culture inside Dak Lak. Ahead of the inter-province
  // rule so "ẩm thực Tây Nguyên" stays a Dak Lak trip.
  {
    match: /dray-nur|buon-don|ho-lak|dia-diem|checkin|san-may|am-thuc|van-hoa|camping/,
    services: ["travel", "tours", "pricing"],
  },
  {
    match: /da-lat|đà lạt|nha-trang|nha trang|pleiku|mang-?den|măng đen|kon-?tum|tay-nguyen|tây nguyên|lien-tinh|liên tỉnh/,
    services: ["highlands", "sixteenSeat", "pricing"],
  },
  { match: /tour|lich-trinh|lịch trình/, services: ["tours", "travel", "pricing"] },
  { match: /tiet-kiem|tiết kiệm|gia-|giá |bang-gia/, services: ["pricing", "carRental", "home"] },
  { match: /thue-xe|thuê xe|tai-xe|tài xế/, services: ["home", "carRental", "pricing"] },
];

/** Default for sightseeing, food and culture posts. */
const fallback: ServiceKey[] = ["travel", "tours", "pricing"];

export function relatedServices(slug: string, title = ""): RelatedService[] {
  const haystack = `${slug} ${title}`.toLowerCase();
  const keys = rules.find((r) => r.match.test(haystack))?.services ?? fallback;
  return keys.map((k) => services[k]);
}
