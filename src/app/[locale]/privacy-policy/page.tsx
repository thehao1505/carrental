import type { Metadata } from "next";
import { PolicyPage } from "@/features/policy/policy-page";
import { requireLocale, resolveLocale, type LocaleParams } from "../locale-params";
import { buildMetadata } from "../page-seo";
import { JsonLd } from "../json-ld";
import { privacyPolicyContent } from "./content";
import { privacyPolicySeo } from "./seo";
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
  return {
    ...buildMetadata("privacyPolicy", locale, privacyPolicySeo[locale]),
    robots: { index: true, follow: true },
  };
}

export default async function Page({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale);
  return (
    <>
      <JsonLd schemas={privacyPolicySeo[locale].schemas} />
      <PolicyPage content={privacyPolicyContent[locale]} />
    </>
  );
}

/** The page's coded metadata, with the title and description set in /admin/seo applied. */
export async function generateMetadata(props: Parameters<typeof codeMetadata>[0]): Promise<Metadata> {
  const locale = resolveLocale((await props.params).locale);
  return withPageSeo(path("privacyPolicy", locale), await codeMetadata(props));
}
