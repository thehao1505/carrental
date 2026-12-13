import type { Metadata } from "next";
import { CorporatePage } from "@/features/thue-xe/corporate-page";
import {
  requireLocale,
  resolveLocale,
  type LocaleParams,
} from "../../locale-params";
import { buildMetadata } from "../../page-seo";
import { JsonLd } from "../../json-ld";
import { corporateContent } from "./content";
import { corporateSeo } from "./seo";
import { withPageSeo } from "@/lib/seo/page-seo";
import { path } from "@/lib/i18n";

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
  return buildMetadata("carRentalCorporate", locale, corporateSeo[locale]);
}

export default async function Page({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale);
  return (
    <>
      <JsonLd schemas={corporateSeo[locale].schemas} />
      <CorporatePage content={corporateContent[locale]} />
    </>
  );
}

/** The page's coded metadata, with the title and description set in /admin/seo applied. */
export async function generateMetadata(props: Parameters<typeof codeMetadata>[0]): Promise<Metadata> {
  const locale = resolveLocale((await props.params).locale);
  return withPageSeo(path("carRentalCorporate", locale), await codeMetadata(props));
}
