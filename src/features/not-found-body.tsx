"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";
import { defaultLocale, prefixedLocales } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

export type NotFoundCopy = Dictionary["notFound"] & {
  homeHref: string;
  contactHref: string;
};

/**
 * The 404 message, in the language of the URL that missed.
 *
 * not-found.tsx gets no route params, and reading the locale from a request
 * header (`headers()`) would make every page under the layout render
 * dynamically, because Next prerenders the not-found boundary with each route.
 * So the server passes the copy for every locale and the browser picks one
 * from the path: /en/... is English, anything else the default locale.
 */
export default function NotFoundBody({
  copy,
}: {
  copy: Record<Locale, NotFoundCopy>;
}) {
  const prefix = usePathname()?.split("/")[1]?.toLowerCase();
  const locale = prefixedLocales.find((l) => l === prefix) ?? defaultLocale;
  const c = copy[locale];

  return (
    <div className="max-w-2xl mx-auto px-6 py-24 text-center">
      <p className="text-6xl font-bold text-forest-500 mb-4">404</p>
      <h1 className="text-2xl font-bold text-forest-600 mb-4">{c.heading}</h1>
      <p className="text-gray-600 mb-8">{c.body}</p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Link
          href={c.homeHref}
          className="rounded-md bg-forest-500 px-6 py-3 text-white hover:bg-forest-600"
        >
          {c.homeCta}
        </Link>
        <Link
          href={c.contactHref}
          className="rounded-md border border-forest-500 px-6 py-3 text-forest-500 hover:bg-forest-50"
        >
          {c.contactCta}
        </Link>
      </div>
    </div>
  );
}
