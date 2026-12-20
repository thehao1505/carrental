import type { Locale } from "@/lib/i18n/config";

/**
 * The path of this page in `target`, as the page's own hreflang tags declare
 * it (<link rel="alternate" hreflang="en" href="…">), or null when it declares
 * none. Articles pair up only in the database, so switchLocalePath can't know
 * that /tin-tuc/abc is /en/news/xyz; the page's head does.
 */
export function alternatePath(target: Locale): string | null {
  if (typeof document === "undefined") return null;
  const link = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${target}"]`);
  if (!link?.href) return null;
  try {
    return new URL(link.href).pathname;
  } catch {
    return null;
  }
}
