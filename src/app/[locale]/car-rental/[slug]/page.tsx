import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ThueXeSlugPage } from "@/features/thue-xe/thue-xe-card";
import { getCarRentalData } from "@/lib/data";
import {
  carRentalAlternates,
  carRentalUrl,
  defaultLocale,
  formatNumber,
  getDictionary,
  interpolate,
  locales,
  ogLocale,
  path,
  routePaths,
  siteUrl,
  url,
  carRentalPath,
  type Locale,
} from "@/lib/i18n";
import { requireLocale, resolveLocale } from "../../locale-params";
import { priceFor } from "./prices";
import { detailSeo } from "./seo";
import { withPageSeo } from "@/lib/seo/page-seo";

type Params = { params: Promise<{ locale: string; slug: string }> };
type Vehicle = {
  slug: string;
  title: string;
  image: string;
  metaDescription: string;
  content: string;
};

/** "Thuê xe 7 chỗ tại Buôn Ma Thuột – từ 1.100.000đ/ngày", or the bare name. */
function metaTitle(xe: Vehicle, locale: Locale) {
  const price = priceFor(xe.slug, locale);
  return price
    ? interpolate(detailSeo[locale].titleWithPrice, {
        title: xe.title,
        price: formatNumber(price.low, locale),
      })
    : xe.title;
}

const stripTags = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Question/answer pairs from the FAQ already on the page: each
 * `<details><summary>Q</summary><p>A</p></details>` in the vehicle's content.
 * Reading them from the rendered copy keeps the schema and the visible FAQ from
 * drifting apart.
 */
function faqFromContent(content: string) {
  const pairs: { q: string; a: string }[] = [];
  const re =
    /<details[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*<p[^>]*>([\s\S]*?)<\/p>\s*<\/details>/g;
  for (const m of content.matchAll(re)) {
    const q = stripTags(m[1]);
    const a = stripTags(m[2]);
    if (q && a) pairs.push({ q, a });
  }
  return pairs;
}

function buildFaqSchema(xe: Vehicle) {
  const pairs = faqFromContent(xe.content);
  if (pairs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: pairs.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

/*
 * No `dynamicParams = false`: with it, Next 16 answers 404 (NoFallbackError)
 * when a prerendered vehicle page is regenerated, which now happens whenever
 * its SEO settings are saved in /admin/seo and hourly. Unknown slugs never get
 * here anyway: src/proxy.ts 404s any car URL that isn't one of the six
 * vehicles (isPublishedPath), and the page below calls notFound() as a backstop.
 */

export function generateStaticParams({
  params,
}: {
  params: { locale: string };
}) {
  const locale = params.locale as Locale;
  return getCarRentalData(locale).map((xe) => ({ slug: xe.slug }));
}

function buildServiceSchema(xe: Vehicle, locale: Locale) {
  const seo = detailSeo[locale];
  const canonicalUrl = carRentalUrl(xe.slug, locale);
  const price = priceFor(xe.slug, locale);

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: xe.title,
    serviceType: "Car Rental",
    description: xe.metaDescription,
    url: canonicalUrl,
    ...(locale === defaultLocale ? {} : { inLanguage: locale }),
    image: xe.image.startsWith("http") ? xe.image : `${siteUrl}${xe.image}`,
    provider: { "@id": `${siteUrl}/#business` },
    areaServed: [
      { "@type": "City", name: seo.areaServed.city },
      { "@type": "AdministrativeArea", name: seo.areaServed.region },
    ],
    offers: price
      ? {
          "@type": "AggregateOffer",
          priceCurrency: "VND",
          lowPrice: price.low,
          highPrice: price.high,
          offerCount: 1,
          availability: "https://schema.org/InStock",
          url: canonicalUrl,
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: price.low,
            priceCurrency: "VND",
            unitText: "DAY",
            referenceQuantity: {
              "@type": "QuantitativeValue",
              value: 1,
              unitCode: "DAY",
            },
          },
        }
      : {
          "@type": "Offer",
          priceCurrency: "VND",
          availability: "https://schema.org/InStock",
          url: canonicalUrl,
        },
  };
}

function buildBreadcrumbSchema(xe: Vehicle, locale: Locale) {
  const seo = detailSeo[locale];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: seo.breadcrumb.home,
        item: url("home", locale),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: seo.breadcrumb.listing,
        item: url("carRental", locale),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: xe.title,
        item: carRentalUrl(xe.slug, locale),
      },
    ],
  };
}

/**
 * `generateMetadata` resolves the locale without throwing. A `notFound()` raised
 * during metadata generation runs outside the render tree, so Next falls back to
 * its bare error shell instead of the not-found boundary inside this layout —
 * the page component below is what 404s, and that keeps the site chrome.
 */
async function codeMetadata({ params }: Params): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  const seo = detailSeo[locale];
  const xe = getCarRentalData(locale).find((x) => x.slug === slug);

  if (!xe) return { title: seo.fallbackTitle };

  const fill = (template: string) =>
    interpolate(template, { title: xe.title });

  return {
    title: metaTitle(xe, locale),
    description: xe.metaDescription,
    keywords: seo.keywords(xe.title),
    alternates: carRentalAlternates(slug, locale),
    openGraph: {
      title: fill(seo.ogTitle),
      description: xe.metaDescription,
      url: carRentalUrl(slug, locale),
      locale: ogLocale[locale],
      alternateLocale: locales
        .filter((l) => l !== locale && path("carRental", l) !== null)
        .map((l) => ogLocale[l]),
      type: "website",
      images: [
        xe.image
          ? { url: xe.image, width: 800, height: 500, alt: xe.title }
          : { url: "/og-image.jpg", width: 1200, height: 630, alt: xe.title },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fill(seo.twitterTitle),
      description: fill(seo.twitterDescription),
    },
  };
}

/**
 * The "back" link has always pointed at the home page in Vietnamese and at the
 * listing in English. Preserved as-is so this refactor changes no rendered
 * markup; unifying the two is a UX decision, not a refactor.
 */
const backHref = (locale: Locale) =>
  locale === defaultLocale
    ? (path("home", locale) ?? "/")
    : routePaths.carRental[locale];

export default async function CarRentalDetailPage({ params }: Params) {
  const { locale: rawLocale, slug } = await params;
  const locale = requireLocale(rawLocale);
  const items = getCarRentalData(locale);
  const xe = items.find((x) => x.slug === slug);
  if (!xe) notFound();
  const dict = await getDictionary(locale);
  const faqSchema = xe ? buildFaqSchema(xe) : null;

  return (
    <>
      {xe && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(buildServiceSchema(xe, locale)),
            }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(buildBreadcrumbSchema(xe, locale)),
            }}
          />
          {faqSchema && (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
          )}
        </>
      )}
      <ThueXeSlugPage
        dict={dict.carRentalDetail}
        items={items}
        slug={slug}
        backHref={backHref(locale)}
        contactHref={path("contact", locale) ?? "/"}
        carRentalBasePath={routePaths.carRental[locale]}
      />
    </>
  );
}

/** The page's coded metadata, with the title and description set in /admin/seo applied. */
export async function generateMetadata(props: Parameters<typeof codeMetadata>[0]): Promise<Metadata> {
  const { locale: rawLocale, slug } = await props.params;
  const locale = resolveLocale(rawLocale);
  return withPageSeo(carRentalPath(slug, locale), await codeMetadata(props));
}
