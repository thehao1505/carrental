import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  isPublishedPath,
  newsArticle,
  postPath,
  toInternalPath,
  toPublicPath,
} from "@/lib/i18n/routes";
import { defaultLocale } from "@/lib/i18n/config";
import { postExists, renamedTo } from "@/lib/posts/slugs";
import { SESSION_COOKIE, verifySession } from "@/lib/admin/session-token";

/**
 * Rewrite target for URLs that aren't pages. Folders prefixed with `_` are
 * private in the App Router and can never become a route, so this path is
 * guaranteed to match nothing — which sends Next to app/not-found.tsx and its
 * fully server-rendered 404 with the right status.
 */
const NOT_FOUND_PATH = `/${defaultLocale}/_not-found`;

/** Requests the page router doesn't own: API routes, Next internals, files. */
function isNonPageRequest(pathname: string): boolean {
  return (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    // sitemap.xml, robots.txt, llms.txt, /en/llms.txt, files in public/
    /\.[a-z0-9]+$/i.test(pathname)
  );
}

/** An article URL whose slug no published post in that locale has. */
async function isUnknownArticle(pathname: string): Promise<boolean> {
  const article = newsArticle(pathname);
  if (article === null) return false;
  try {
    return !(await postExists(decodeURIComponent(article.slug), article.locale));
  } catch {
    // Malformed percent-encoding: no post can have this slug.
    return true;
  }
}

export async function proxy(request: NextRequest) {
  // Content-Security-Policy is a static header set in next.config.ts. Keep it
  // out of here: a per-request nonce forces every page to render dynamically.
  const requestHeaders = new Headers(request.headers);

  const { pathname } = request.nextUrl;

  // The staff area sits outside the locale routing. Anyone without a valid
  // session goes to the login page; pages and actions check again themselves.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const isLogin = pathname === "/admin/login";
    const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session && !isLogin) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  // The default locale is served without a URL prefix, and its paths are
  // Vietnamese while the app tree is keyed by the English segment names. Map
  // the public path onto the internal route; /en/* already matches its route
  // and passes through untouched.
  const isPage =
    isNonPageRequest(pathname) ||
    (isPublishedPath(pathname) && !(await isUnknownArticle(pathname)));

  const internal = isPage ? toInternalPath(pathname) : null;
  if (internal !== null) {
    const url = request.nextUrl.clone();
    url.pathname = internal;
    return NextResponse.rewrite(url, {
      request: { headers: requestHeaders },
    });
  }

  // The rewrite target stays reachable on its own, which would publish every
  // Vietnamese page at a second URL (/vi/car-rental as well as /thue-xe).
  // Send the internal form back to the canonical public one.
  if (
    pathname === `/${defaultLocale}` ||
    pathname.startsWith(`/${defaultLocale}/`)
  ) {
    const publicPath = toPublicPath(pathname);
    if (publicPath !== null) {
      const url = request.nextUrl.clone();
      url.pathname = publicPath;
      return NextResponse.redirect(url, 308);
    }
  }

  // A renamed article: send the old URL to the new one, permanently.
  const oldArticle = newsArticle(pathname);
  if (oldArticle !== null) {
    let decoded: string | null = null;
    try {
      decoded = decodeURIComponent(oldArticle.slug);
    } catch {}
    const target = decoded ? await renamedTo(decoded, oldArticle.locale) : null;
    if (target) {
      const url = request.nextUrl.clone();
      url.pathname = postPath(oldArticle.locale, encodeURIComponent(target));
      return NextResponse.redirect(url, 308);
    }
  }

  // Not a page we publish. Answer with the 404 before the router sees it:
  // otherwise /car-rental or /abc would match app/[locale] as a locale and 404
  // from inside the page, which Next serves as an error shell rendered on the
  // client instead of real HTML.
  if (!isPage) {
    const url = request.nextUrl.clone();
    url.pathname = NOT_FOUND_PATH;
    return NextResponse.rewrite(url, {
      request: { headers: requestHeaders },
    });
  }

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
