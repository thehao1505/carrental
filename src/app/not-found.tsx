import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { defaultLocale, getDictionary, path } from "@/lib/i18n";
import NotFoundBody from "@/features/not-found-body";
import { notFoundCopy } from "@/features/not-found-copy";
import Header from "@/features/header";
import Footer from "@/features/footer";
import SubHeader from "@/features/sub-header";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * The site's 404 page.
 *
 * The root layout lives at app/[locale]/layout.tsx, and Next resolves a failed
 * route match against this top-level boundary rather than against a not-found
 * nested inside that layout — so nothing wraps this file and it renders its own
 * <html>, <body> and site chrome. Keeping a single 404 here means every kind of
 * miss (unknown path, unknown locale prefix, unknown slug) lands on the same
 * page instead of some of them falling through to Next's bare error shell.
 *
 * Analytics is deliberately left out: a 404 is not a pageview worth recording.
 *
 * not-found.tsx never receives route params, and reading the locale from a
 * request header would make every page dynamic (Next prerenders this boundary
 * with each route). So the chrome is in the default locale and NotFoundBody
 * picks the message's language from the URL in the browser.
 */
export default async function NotFound() {
  const locale = defaultLocale;
  const dict = await getDictionary(locale);
  const copy = await notFoundCopy();

  return (
    <html lang={dict.htmlLang}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SubHeader dict={dict.subHeader} />
        <Header
          dict={dict}
          homeHref={path("home", locale) ?? "/"}
          contactHref={path("contact", locale) ?? "/lien-he"}
          locale={locale}
        />
        <main>
          <NotFoundBody copy={copy} />
        </main>
        <Footer dict={dict} locale={locale} />
      </body>
    </html>
  );
}
