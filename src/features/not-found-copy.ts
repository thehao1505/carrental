import { getDictionary, locales, path, type Locale } from "@/lib/i18n";
import type { NotFoundCopy } from "./not-found-body";

/** The 404 copy for every locale, for NotFoundBody to choose from. */
export async function notFoundCopy(): Promise<Record<Locale, NotFoundCopy>> {
  const entries = await Promise.all(
    locales.map(async (l) => {
      const { notFound } = await getDictionary(l);
      const copy: NotFoundCopy = {
        ...notFound,
        homeHref: path("home", l) ?? "/",
        contactHref: path("contact", l) ?? "/",
      };
      return [l, copy] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<Locale, NotFoundCopy>;
}
