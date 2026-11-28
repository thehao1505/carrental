import { generateBreadcrumb } from "@/lib/schema";
import { defaultLocale, siteUrl, url, type Locale } from "@/lib/i18n";
import type { PageSeo } from "../../page-seo";
import { highlandsContent } from "./content";
import { priceRange } from "./routes-data";

/** FAQ schema read from the page's own FAQ, so the two can't drift apart. */
function faqSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    ...(locale === defaultLocale ? {} : { inLanguage: locale }),
    mainEntity: highlandsContent[locale].faq.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

const places: Record<Locale, string[]> = {
  vi: ["Đắk Lắk", "Gia Lai", "Lâm Đồng", "Khánh Hòa", "Quảng Ngãi", "TP. Hồ Chí Minh"],
  en: ["Dak Lak", "Gia Lai", "Lam Dong", "Khanh Hoa", "Quang Ngai", "Ho Chi Minh City"],
};

function serviceSchema(locale: Locale) {
  const pageUrl = url("carRentalHighlands", locale) ?? siteUrl;
  const { low, high } = priceRange();
  const vi = locale === "vi";
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: vi ? "Thuê Xe Du Lịch Tây Nguyên" : "Central Highlands Car Rental",
    serviceType: "Car Rental",
    description: vi
      ? "Thuê xe du lịch Tây Nguyên có tài xế, khởi hành từ Buôn Ma Thuột: đi Pleiku, Măng Đen, Đà Lạt, Nha Trang, Quy Nhơn, Tuy Hòa, TP. Hồ Chí Minh và lịch trình 3–4 ngày."
      : "Central Highlands car rental with a driver from Buon Ma Thuot: Pleiku, Mang Den, Da Lat, Nha Trang, Quy Nhon, Tuy Hoa, Ho Chi Minh City and 3–4 day itineraries.",
    url: pageUrl,
    ...(vi ? {} : { inLanguage: locale }),
    image: `${siteUrl}/images/taynguyen.webp`,
    provider: { "@id": `${siteUrl}/#business` },
    areaServed: [
      { "@type": "City", name: vi ? "Buôn Ma Thuột" : "Buon Ma Thuot" },
      ...places[locale].map((name) => ({ "@type": "AdministrativeArea", name })),
    ],
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "VND",
      lowPrice: low,
      highPrice: high,
      availability: "https://schema.org/InStock",
      url: pageUrl,
    },
  };
}

function breadcrumb(locale: Locale) {
  const vi = locale === "vi";
  return generateBreadcrumb([
    { name: vi ? "Trang chủ" : "Home", url: url("home", locale) ?? siteUrl },
    { name: vi ? "Thuê xe" : "Car Rental", url: url("carRental", locale) ?? siteUrl },
    {
      name: vi ? "Thuê xe du lịch Tây Nguyên" : "Central Highlands",
      url: url("carRentalHighlands", locale) ?? siteUrl,
    },
  ]);
}

const ogImage = (alt: string) => [
  { url: "/images/taynguyen.webp", width: 1200, height: 773, alt },
];

export const highlandsSeo: Record<Locale, PageSeo> = {
  vi: {
    title: "Thuê Xe Du Lịch Tây Nguyên Có Tài Xế | Đi Pleiku, Đà Lạt",
    description:
      "Thuê xe du lịch Tây Nguyên có tài xế từ Buôn Ma Thuột: đi Pleiku, Măng Đen, Đà Lạt, Nha Trang, Quy Nhơn. Bảng giá 1 chiều, khứ hồi và tour 3–4 ngày.",
    keywords: [
      "thuê xe du lịch Tây Nguyên",
      "thuê xe Buôn Ma Thuột đi Đà Lạt",
      "thuê xe Buôn Ma Thuột đi Nha Trang",
      "thuê xe Buôn Ma Thuột đi Pleiku",
      "thuê xe đi Măng Đen",
      "thuê xe Buôn Ma Thuột đi Quy Nhơn",
      "thuê xe Buôn Ma Thuột đi Sài Gòn",
      "tour Tây Nguyên xe riêng",
      "DVDL Đại Dương Ban Mê",
    ],
    og: {
      title: "Thuê Xe Du Lịch Tây Nguyên Có Tài Xế | DVDL Đại Dương Ban Mê",
      description:
        "Từ Buôn Ma Thuột đi Pleiku, Măng Đen, Đà Lạt, Nha Trang, Quy Nhơn. Giá tính sẵn theo tuyến, xe 4–16 chỗ, đặt xe 24/7.",
      images: ogImage("Thuê xe du lịch Tây Nguyên – DVDL Đại Dương Ban Mê"),
    },
    twitter: {
      title: "Thuê Xe Du Lịch Tây Nguyên | DVDL Đại Dương Ban Mê",
      description: "Từ Buôn Ma Thuột đi Pleiku, Măng Đen, Đà Lạt, Nha Trang, Quy Nhơn. Xe có tài xế, đặt 24/7.",
    },
    schemas: [serviceSchema("vi"), faqSchema("vi"), breadcrumb("vi")],
  },
  en: {
    title: "Central Highlands Car Rental With Driver | Pleiku, Da Lat",
    description:
      "Central Highlands car rental with a driver from Buon Ma Thuot: Pleiku, Mang Den, Da Lat, Nha Trang, Quy Nhon. One-way, return and 3–4 day prices.",
    keywords: [
      "Central Highlands car rental",
      "Buon Ma Thuot to Da Lat car",
      "Buon Ma Thuot to Nha Trang car",
      "Buon Ma Thuot to Pleiku car",
      "car to Mang Den",
      "private car Central Highlands tour",
      "DVDL Dai Duong Ban Me",
    ],
    og: {
      title: "Central Highlands Car Rental With Driver | DVDL Dai Duong Ban Me",
      description:
        "From Buon Ma Thuot to Pleiku, Mang Den, Da Lat, Nha Trang and Quy Nhon. Prices set per route, 4–16 seat vehicles, bookings 24/7.",
      images: ogImage("Central Highlands car rental – DVDL Dai Duong Ban Me"),
    },
    twitter: {
      title: "Central Highlands Car Rental | DVDL Dai Duong Ban Me",
      description: "From Buon Ma Thuot to Pleiku, Mang Den, Da Lat, Nha Trang and Quy Nhon, with a driver.",
    },
    schemas: [serviceSchema("en"), faqSchema("en"), breadcrumb("en")],
  },
};
