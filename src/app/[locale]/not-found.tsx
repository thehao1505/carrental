import NotFoundBody from "@/features/not-found-body";
import { notFoundCopy } from "@/features/not-found-copy";

/**
 * 404 for a route that matched but then called `notFound()` — an unknown locale
 * segment, or an article slug that doesn't exist.
 *
 * Next picks the boundary by *why* the 404 happened: a URL that matches no
 * route at all goes to app/not-found.tsx, which renders its own shell; a
 * `notFound()` thrown inside a matched route comes here, where the surrounding
 * app/[locale]/layout.tsx already supplies <html>, header and footer. Both
 * files are needed — one alone leaves the other case on Next's bare error page.
 *
 * Don't read request headers here: Next prerenders this boundary with every
 * route under the layout, so `headers()` would make the whole site dynamic.
 * NotFoundBody picks the language from the URL in the browser instead.
 */
export default async function LocaleNotFound() {
  return <NotFoundBody copy={await notFoundCopy()} />;
}
