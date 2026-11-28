import type { Locale } from "@/lib/i18n";

/**
 * Per-locale copy for a vehicle detail page. `{title}` is filled with the
 * vehicle name and `{price}` with its lowest daily rate via `interpolate`; see
 * src/lib/i18n/interpolate.ts. The meta description is per vehicle, in
 * `metaDescription` of src/lib/data/car-rental*.ts.
 */
export type DetailSeo = {
  /** Shown when the slug matches no vehicle. */
  fallbackTitle: string;
  /** `<title>` when the vehicle has a daily price; `{title}` alone otherwise. */
  titleWithPrice: string;
  keywords: (title: string) => string[];
  ogTitle: string;
  twitterTitle: string;
  twitterDescription: string;
  breadcrumb: { home: string; listing: string };
  areaServed: { city: string; region: string };
};

export const detailSeo: Record<Locale, DetailSeo> = {
  vi: {
    fallbackTitle: "Dịch Vụ Thuê Xe",
    titleWithPrice: "{title} – từ {price}đ/ngày",
    keywords: (title) => [
      title,
      `${title.replace(/ tại /, " ")} có tài xế`,
      "thuê xe du lịch Đắk Lắk",
      "thuê xe Buôn Ma Thuột",
      "DVDL Đại Dương Ban Mê",
      "xe có tài xế BMT",
    ],
    ogTitle: "{title} | DVDL Đại Dương Ban Mê",
    twitterTitle: "{title} | DVDL Đại Dương Ban Mê",
    twitterDescription: "Dịch vụ {title} tại Buôn Ma Thuột - Đắk Lắk.",
    breadcrumb: { home: "Trang chủ", listing: "Thuê xe" },
    areaServed: { city: "Buôn Ma Thuột", region: "Đắk Lắk" },
  },
  en: {
    fallbackTitle: "Car Rental Service",
    titleWithPrice: "{title} – from {price} VND/day",
    keywords: (title) => [
      title,
      "car rental Dak Lak",
      "car rental Buon Ma Thuot",
      "car with driver Buon Ma Thuot",
    ],
    ogTitle: "{title} | DVDL Dai Duong Ban Me",
    twitterTitle: "{title} | DVDL Dai Duong Ban Me",
    twitterDescription: "{title} in Buon Ma Thuot - Dak Lak.",
    breadcrumb: { home: "Home", listing: "Car Rental" },
    areaServed: { city: "Buon Ma Thuot", region: "Dak Lak" },
  },
};
