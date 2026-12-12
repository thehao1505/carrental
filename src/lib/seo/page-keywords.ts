/**
 * The focus keyword of every page that isn't a news post (posts keep theirs
 * in the database, set in the editor). Same format as the editor's field:
 * "main keyword, secondary, secondary". `null` means the page isn't meant to
 * rank for a search phrase (legal pages, contact), so it isn't scored on
 * keywords.
 *
 * Every page, post or not, is scored by the same checklist
 * (src/features/admin/seo/analyze.ts); this is what lets it check keywords on
 * service pages and catch a post and a page chasing the same phrase.
 * Keys are public paths, as in the sitemap.
 */
export const PAGE_KEYWORDS: Record<string, string | null> = {
  "/": "thuê xe du lịch Buôn Ma Thuột, thuê xe có tài xế, xe 4 đến 45 chỗ",
  "/bang-gia": "bảng giá thuê xe du lịch Buôn Ma Thuột, giá thuê xe Đắk Lắk",
  "/dat-xe": "đặt xe online, giá ước tính",
  "/gioi-thieu": "DVDL Đại Dương Ban Mê",
  "/lien-he": null,
  "/tin-tuc": "cẩm nang du lịch Đắk Lắk, tin tức du lịch",
  "/thue-xe": "dịch vụ thuê xe Buôn Ma Thuột, thuê xe có tài xế",
  "/tour-dak-lak": "tour Đắk Lắk xe riêng, tour Tây Nguyên",
  "/thue-xe/du-lich-dak-lak": "thuê xe du lịch Đắk Lắk, Buôn Đôn, Hồ Lắk, Dray Nur",
  "/thue-xe/du-lich-tay-nguyen": "thuê xe du lịch Tây Nguyên, Pleiku, Đà Lạt",
  "/thue-xe/don-san-bay-buon-ma-thuot": "đón sân bay Buôn Ma Thuột, xe đưa đón sân bay",
  "/thue-xe/doanh-nghiep": "thuê xe doanh nghiệp Đắk Lắk, hóa đơn VAT",
  "/thue-xe/thue-xe-4-cho": "thuê xe 4 chỗ Buôn Ma Thuột",
  "/thue-xe/thue-xe-7-cho": "thuê xe 7 chỗ Buôn Ma Thuột",
  "/thue-xe/thue-xe-16-cho": "thuê xe 16 chỗ Buôn Ma Thuột",
  "/thue-xe/thue-xe-29-cho": "thuê xe 29 chỗ Buôn Ma Thuột",
  "/thue-xe/thue-xe-45-cho": "thuê xe 45 chỗ Buôn Ma Thuột",
  "/thue-xe/thue-xe-limousine": "thuê xe limousine Buôn Ma Thuột",
  "/chinh-sach-bao-mat": null,
  "/chinh-sach-van-chuyen": null,

  "/en": "car rental Dak Lak, car with driver, Buon Ma Thuot",
  "/en/pricing": "car rental price list Dak Lak",
  "/en/booking": "book a car online, instant estimate",
  "/en/about": "DVDL Dai Duong Ban Me",
  "/en/contact": null,
  "/en/news": "Dak Lak travel guides",
  "/en/car-rental": "car rental service Buon Ma Thuot",
  "/en/dak-lak-tours": "Dak Lak private tours, Central Highlands",
  "/en/car-rental/dak-lak-travel": "Dak Lak tourist car rental",
  "/en/car-rental/central-highlands": "Central Highlands car rental with driver, Pleiku, Da Lat",
  "/en/car-rental/airport-transfer": "Buon Ma Thuot airport transfer",
  "/en/car-rental/corporate": "corporate car rental Dak Lak, VAT invoices",
  "/en/car-rental/car-rental-4-seat": "4-seat car rental Buon Ma Thuot",
  "/en/car-rental/car-rental-7-seat": "7-seat car rental Buon Ma Thuot",
  "/en/car-rental/car-rental-16-seat": "16-seat car rental Buon Ma Thuot",
  "/en/car-rental/car-rental-29-seat": "29-seat car rental Buon Ma Thuot",
  "/en/car-rental/car-rental-45-seat": "45-seat car rental Buon Ma Thuot",
  "/en/car-rental/car-rental-limousine": "limousine car rental Buon Ma Thuot",
  "/en/privacy-policy": null,
  "/en/booking-policy": null,
};
