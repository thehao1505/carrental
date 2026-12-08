import type { Metadata } from "next";
import BookingWizard from "@/features/dat-xe/booking-wizard";
import { getDictionary, path } from "@/lib/i18n";
import { requireLocale, resolveLocale, type LocaleParams } from "../locale-params";
import { buildMetadata } from "../page-seo";
import { JsonLd } from "../json-ld";
import { bookingSeo } from "./seo";
import { quickPlaces } from "./places";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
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
