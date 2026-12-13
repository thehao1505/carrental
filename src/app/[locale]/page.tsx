import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsSection } from "@/features/trang-chu/news-section";
import { CabinHero } from "@/features/trang-chu/cabin-hero";
import { FleetLineup } from "@/features/trang-chu/fleet-lineup";
import Testimonials from "@/features/trang-chu/testimonials";
import { getTestimonials } from "@/lib/data";
import {
  alternates,
  defaultLocale,
  getDictionary,
  locales,
  ogLocale,
  path,
  routePaths,
  siteUrl,
  url,
  type Locale,
} from "@/lib/i18n";
import { requireLocale, resolveLocale, type LocaleParams } from "./locale-params";
import { withPageSeo } from "@/lib/seo/page-seo";

/**
 * Blog posts come from /admin and have no `language` field, so they exist only
 * in Vietnamese. The home page therefore shows the news strip in the default
 * locale only — the same reason `news` sits in `hreflangExcluded`.
 */
const hasNewsContent = (locale: Locale) => locale === defaultLocale;

/**
 * `generateMetadata` resolves the locale without throwing. A `notFound()` raised
 * during metadata generation runs outside the render tree, so Next falls back to
 * its bare error shell instead of the not-found boundary inside this layout —
 * the page component below is what 404s, and that keeps the site chrome.
 */
async function codeMetadata({
  params,
}: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const { site } = await getDictionary(locale);
  const homeUrl = url("home", locale) ?? siteUrl;

  return {
    title: { absolute: site.ogTitle },
    description: site.description,
    alternates: alternates("home", locale),
    openGraph: {
      title: site.ogTitle,
      description: site.description,
      url: homeUrl,
      locale: ogLocale[locale],
      alternateLocale: locales
        .filter((l) => l !== locale && path("home", l) !== null)
        .map((l) => ogLocale[l]),
      type: "website",
      images: [
        {
          url: "/og-image.jpg",
          width: 1200,
          height: 630,
          alt: site.ogImageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: site.twitterTitle,
      description: site.description,
      images: ["/og-image.jpg"],
    },
  };
}

/**
 * The business entity is declared once, on the default-locale home page, and
 * every other page (including /en) points at it by @id. Redefining it per
 * locale would create duplicate entities in Google's knowledge graph.
 */
const businessSchema = {
  "@context": "https://schema.org",
  "@type": ["AutoRental", "TravelAgency"],
  "@id": `${siteUrl}/#business`,
  name: "DVDL Đại Dương Ban Mê",
  alternateName: "Đại Dương Ban Mê",
  url: siteUrl,
  logo: `${siteUrl}/images/logo-light.png`,
  image: `${siteUrl}/og-image.jpg`,
  telephone: "+84941437070",
  email: "dvdldaiduong@gmail.com",
  address: {
    "@type": "PostalAddress",
    streetAddress: "252/6 Phan Huy Chú",
    addressLocality: "Buôn Ma Thuột",
    addressRegion: "Đắk Lắk",
    postalCode: "630000",
    addressCountry: "VN",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 12.64246,
    longitude: 107.99786,
  },
  hasMap: "https://maps.app.goo.gl/7AeopSFXS4vKVxwL6",
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday", "Tuesday", "Wednesday", "Thursday",
        "Friday", "Saturday", "Sunday",
      ],
      // Bookings and dispatch run around the clock (owner, 2026-11-26).
      opens: "00:00",
      closes: "23:59",
    },
  ],
  priceRange: "$$",
  areaServed: [
    { "@type": "City", name: "Buôn Ma Thuột" },
    { "@type": "AdministrativeArea", name: "Đắk Lắk" },
    { "@type": "AdministrativeArea", name: "Tây Nguyên" },
  ],
  sameAs: [
    "https://www.facebook.com/dvdldaiduong",
    // Google Business Profile, by CID (0x764224a5c2a39efe in the Maps embed).
    "https://www.google.com/maps?cid=8521413739292106494",
    "https://zalo.me/0941437070",
  ],
  foundingDate: "2018",
};

const websiteSchema: Record<Locale, Record<string, unknown>> = {
  vi: {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: "DVDL Đại Dương Ban Mê",
    description:
      "Cho thuê xe du lịch có tài xế tại Buôn Ma Thuột, Đắk Lắk – xe 4 đến 45 chỗ, tour Tây Nguyên",
    inLanguage: "vi-VN",
    publisher: { "@id": `${siteUrl}/#business` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}${routePaths.news.vi}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  },
  en: {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/en#website`,
    url: `${siteUrl}/en`,
    name: "DVDL Dai Duong Ban Me",
    description:
      "Car rental with driver in Buon Ma Thuot, Dak Lak – 4 to 45-seat vehicles and Central Highlands tours",
    inLanguage: "en",
    publisher: { "@id": `${siteUrl}/#business` },
  },
};

export default async function Home({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale);
  const dict = await getDictionary(locale);

  return (
    <>
      {locale === defaultLocale && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(businessSchema) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteSchema[locale]),
        }}
      />
      <CabinHero
        dict={dict.pages.home.hero}
        vehicles={dict.pages.home.vehicles}
        pricingHref={path("pricing", locale) ?? "/"}
        carRentalBasePath={routePaths.carRental[locale]}
      />
      <FleetLineup
        dict={dict.pages.home.fleet}
        items={dict.pages.home.vehicles}
        viewLabel={dict.pages.home.hero.viewVehicle}
        carRentalBasePath={routePaths.carRental[locale]}
      />
      {hasNewsContent(locale) && (
        <Suspense>
          <NewsSection
            dict={dict.newsSection}
            locale={locale}
            basePath={path("news", locale) ?? "/"}
          />
        </Suspense>
      )}
      <Testimonials
        dict={dict.testimonials}
        items={getTestimonials(locale)}
        callCta={dict.pages.home.hero.callCta}
        zaloCta={dict.pages.home.hero.zaloCta}
      />
    </>
  );
}

/** The page's coded metadata, with the title and description set in /admin/seo applied. */
export async function generateMetadata(props: Parameters<typeof codeMetadata>[0]): Promise<Metadata> {
  const locale = resolveLocale((await props.params).locale);
  return withPageSeo(path("home", locale), await codeMetadata(props));
}
