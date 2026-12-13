import type { Metadata } from "next";
import LienHeCard from "@/features/lien-he/lien-he-card";
import { getDictionary, path } from "@/lib/i18n";
import { requireLocale, resolveLocale, type LocaleParams } from "../locale-params";
import { buildMetadata } from "../page-seo";
import { JsonLd } from "../json-ld";
import { contactSeo } from "./seo";
import { withPageSeo } from "@/lib/seo/page-seo";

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
  return buildMetadata("contact", locale, contactSeo[locale]);
}

export default async function ContactPage({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale);
  const dict = await getDictionary(locale);

  return (
    <>
      <JsonLd schemas={contactSeo[locale].schemas} />
      <LienHeCard
        dict={{
          map: dict.map,
          subHeader: dict.subHeader,
          contact: dict.pages.contact,
        }}
        locale={locale}
      />
    </>
  );
}

/** The page's coded metadata, with the title and description set in /admin/seo applied. */
export async function generateMetadata(props: Parameters<typeof codeMetadata>[0]): Promise<Metadata> {
  const locale = resolveLocale((await props.params).locale);
  return withPageSeo(path("contact", locale), await codeMetadata(props));
}
