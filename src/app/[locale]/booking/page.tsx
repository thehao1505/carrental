import type { Metadata } from "next";
import BookingWizard from "@/features/dat-xe/booking-wizard";
import { getDictionary, path } from "@/lib/i18n";
import { requireLocale, resolveLocale, type LocaleParams } from "../locale-params";
import { buildMetadata } from "../page-seo";
import { JsonLd } from "../json-ld";
import { bookingSeo } from "./seo";
import { quickPlaces } from "./places";
import { withPageSeo } from "@/lib/seo/page-seo";

async function codeMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return buildMetadata("booking", locale, bookingSeo[locale]);
}

export default async function BookingPage({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale);
  const dict = await getDictionary(locale);

  return (
    <>
      <JsonLd schemas={bookingSeo[locale].schemas} />
      <BookingWizard
        dict={dict.booking}
        locale={locale}
        places={quickPlaces(locale)}
        privacyHref={path("privacyPolicy", locale) as string}
      />
    </>
  );
}

/** The page's coded metadata, with the title and description set in /admin/seo applied. */
export async function generateMetadata(props: Parameters<typeof codeMetadata>[0]): Promise<Metadata> {
  const locale = resolveLocale((await props.params).locale);
  return withPageSeo(path("booking", locale), await codeMetadata(props));
}
