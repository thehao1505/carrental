import { generateBreadcrumb } from "@/lib/schema";
import { defaultLocale, formatNumber, siteUrl, url, type Locale } from "@/lib/i18n";
import { bangGia } from "@/features/bang-gia/prices";
import type { PageSeo } from "../../page-seo";
import { airportContent, airportPriceRange } from "./content";

/** FAQ schema read from the page's own FAQ, so the two can't drift apart. */
function faqSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    ...(locale === defaultLocale ? {} : { inLanguage: locale }),
    mainEntity: airportContent[locale].faq.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

function serviceSchema(locale: Locale) {
  const pageUrl = url("carRentalAirport", locale) ?? siteUrl;
  const { low, high } = airportPriceRange();
  const vi = locale === "vi";
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: vi ? "Đón Sân Bay Buôn Ma Thuột" : "Buon Ma Thuot Airport Transfer",
    serviceType: "Airport transfer",
    description: vi
      ? "Xe đưa đón sân bay Buôn Ma Thuột (BMV) có tài xế, giá cố định: về trung tâm thành phố, đi Buôn Đôn, Eakar, Gia Nghĩa, Pleiku. Xe 4–45 chỗ, đặt xe 24/7."
      : "Buon Ma Thuot airport (BMV) transfers with a driver at fixed prices: to the city centre, Buon Don, Ea Kar, Gia Nghia and Pleiku. 4–45 seat vehicles, bookings 24/7.",
    url: pageUrl,
    ...(vi ? {} : { inLanguage: locale }),
    image: `${siteUrl}/images/thue-xe-7-cho.webp`,
    provider: { "@id": `${siteUrl}/#business` },
    areaServed: [
      { "@type": "Airport", name: vi ? "Sân bay Buôn Ma Thuột" : "Buon Ma Thuot Airport", iataCode: "BMV" },
      { "@type": "City", name: vi ? "Buôn Ma Thuột" : "Buon Ma Thuot" },
      { "@type": "AdministrativeArea", name: vi ? "Đắk Lắk" : "Dak Lak" },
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
      name: vi ? "Đón sân bay Buôn Ma Thuột" : "Airport transfer",
      url: url("carRentalAirport", locale) ?? siteUrl,
    },
  ]);
}

const ogImage = (alt: string) => [
  { url: "/images/thue-xe-7-cho.webp", width: 1080, height: 1080, alt },
];

const from = (locale: Locale) => {
  const n = formatNumber(bangGia.airport.city[0], locale);
  return locale === "vi" ? `${n}đ` : `${n} VND`;
};

export const airportSeo: Record<Locale, PageSeo> = {
  vi: {
    title: `Đón Sân Bay Buôn Ma Thuột Từ ${from("vi")}, Xe 4–45 Chỗ`,
    description: `Xe đưa đón sân bay Buôn Ma Thuột có tài xế, giá cố định: về trung tâm từ ${from("vi")}, đi Buôn Đôn, Eakar, Gia Nghĩa, Pleiku. Xe 4–45 chỗ, đặt 24/7.`,
    keywords: [
      "đón sân bay Buôn Ma Thuột",
      "xe đưa đón sân bay Buôn Ma Thuột",
      "thuê xe sân bay Buôn Ma Thuột",
      "taxi sân bay Buôn Ma Thuột",
      "xe sân bay Buôn Ma Thuột về trung tâm",
      "đưa đón sân bay Đắk Lắk",
      "sân bay BMV",
      "DVDL Đại Dương Ban Mê",
    ],
    og: {
      title: "Đón Sân Bay Buôn Ma Thuột – Xe Có Tài Xế, Giá Cố Định",
      description: `Sân bay về trung tâm từ ${from("vi")}/lượt. Đi thẳng Buôn Đôn, Gia Nghĩa, Pleiku. Xe 4–45 chỗ, đặt 24/7.`,
      images: ogImage("Xe đón sân bay Buôn Ma Thuột – DVDL Đại Dương Ban Mê"),
    },
    twitter: {
      title: "Đón Sân Bay Buôn Ma Thuột | DVDL Đại Dương Ban Mê",
      description: `Sân bay về trung tâm từ ${from("vi")}/lượt, xe 4–45 chỗ có tài xế, đặt 24/7.`,
    },
    schemas: [serviceSchema("vi"), faqSchema("vi"), breadcrumb("vi")],
  },
  en: {
    title: `Buon Ma Thuot Airport Transfer From ${from("en")} | 24/7`,
    description: `Buon Ma Thuot airport transfers with a driver at fixed prices: city centre from ${from("en")}, Buon Don, Ea Kar, Gia Nghia, Pleiku. 4–45 seats, bookings 24/7.`,
    keywords: [
      "Buon Ma Thuot airport transfer",
      "Buon Ma Thuot airport taxi",
      "BMV airport transfer",
      "Buon Ma Thuot airport to city centre",
      "Dak Lak airport pick-up",
      "DVDL Dai Duong Ban Me",
    ],
    og: {
      title: "Buon Ma Thuot Airport Transfer – Private Car With Driver",
      description: `Airport to the city centre from ${from("en")}. Straight on to Buon Don, Gia Nghia or Pleiku. 4–45 seats, 24/7.`,
      images: ogImage("Buon Ma Thuot airport transfer – DVDL Dai Duong Ban Me"),
    },
    twitter: {
      title: "Buon Ma Thuot Airport Transfer | DVDL Dai Duong Ban Me",
      description: `Airport to the city centre from ${from("en")}, 4–45 seat vehicles with a driver, 24/7.`,
    },
    schemas: [serviceSchema("en"), faqSchema("en"), breadcrumb("en")],
  },
};
