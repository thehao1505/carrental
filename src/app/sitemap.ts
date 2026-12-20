import { execSync } from "node:child_process";
import { getDb, schema } from "@/db";
import { and, eq, lte, sql } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { defaultLocale, locales, type Locale } from "@/lib/i18n/config";
import {
  carRentalSlugs,
  carRentalUrl,
  hreflangExcluded,
  postUrl,
  url as routeUrl,
  vehicleIds,
  type RouteKey,
} from "@/lib/i18n/routes";

/**
 * Rebuilt at least hourly. Saving a post in /admin also revalidates it at once;
 * this covers scheduled posts going live and edits made outside the admin.
 */
export const revalidate = 3600;

const repoRoot = process.cwd();
const dateCache = new Map<string, string | null>();

// Returns YYYY-MM-DD of the most recent commit touching any of `paths`, or null
// if git is unavailable (e.g. ISR revalidation on a serverless runtime without
// .git). Memoized so multiple routes that share a source file only shell out once.
function gitLastModified(paths: string[]): string | null {
  const key = paths.join("|");
  if (dateCache.has(key)) return dateCache.get(key) ?? null;
  try {
    // `:(literal)` is required because the app paths contain [locale], and git
    // would otherwise read the brackets as a pathspec glob and match nothing.
    const args = paths
      .map((p) => JSON.stringify(`:(literal)${p}`))
      .join(" ");
    const out = execSync(`git log -1 --format=%cs -- ${args}`, {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    const result = /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : null;
    dateCache.set(key, result);
    return result;
  } catch {
    dateCache.set(key, null);
    return null;
  }
}

// Per-route source files + a fallback date that should be bumped manually when
// the route's content materially changes. Fallbacks fire when git isn't
// available (runtime regen on serverless); during `next build` real git dates
// take precedence.
//
// Each entry emits one URL per locale that has a path for it (see routePaths),
// with hreflang alternates so Google sees the reciprocal set in the sitemap too.
const STATIC_ROUTES: Array<{
  key: RouteKey;
  files: string[];
  fallback: string;
}> = [
  { key: "home", files: ["src/app/[locale]/page.tsx"], fallback: "2026-06-07" },
  { key: "pricing", files: ["src/app/[locale]/pricing"], fallback: "2026-06-08" },
  {
    key: "booking",
    files: ["src/app/[locale]/booking", "src/features/dat-xe"],
    fallback: "2026-12-06",
  },
  { key: "about", files: ["src/app/[locale]/about"], fallback: "2026-06-08" },
  { key: "contact", files: ["src/app/[locale]/contact"], fallback: "2026-05-08" },
  { key: "news", files: ["src/app/[locale]/news"], fallback: "2026-06-08" },
  {
    key: "carRental",
    files: ["src/app/[locale]/car-rental", "src/lib/data/car-rental.ts"],
    fallback: "2026-06-09",
  },
  { key: "tours", files: ["src/app/[locale]/dak-lak-tours"], fallback: "2026-06-07" },
  {
    key: "carRentalTravel",
    files: ["src/app/[locale]/car-rental/dak-lak-travel"],
    fallback: "2026-06-08",
  },
  {
    key: "carRentalHighlands",
    files: [
      "src/app/[locale]/car-rental/central-highlands",
      "src/features/bang-gia/price-tables.ts",
    ],
    fallback: "2026-11-28",
  },
  {
    key: "carRentalAirport",
    files: [
      "src/app/[locale]/car-rental/airport-transfer",
      "src/features/bang-gia/price-tables.ts",
    ],
    fallback: "2026-11-30",
  },
  {
    key: "carRentalCorporate",
    files: ["src/app/[locale]/car-rental/corporate"],
    fallback: "2026-06-15",
  },
  {
    key: "privacyPolicy",
    files: ["src/app/[locale]/privacy-policy"],
    fallback: "2026-06-08",
  },
  {
    key: "shippingPolicy",
    files: ["src/app/[locale]/booking-policy"],
    fallback: "2026-06-08",
  },
];

/** hreflang map for a route, skipping locales with no translation. */
/**
 * hreflang map for a route. Mirrors `alternates()` in src/lib/i18n/routes.ts —
 * same locales, same x-default, same exclusions — so the sitemap and the page's
 * own <link rel="alternate"> tags never disagree. Google cross-checks them.
 */
function languagesFor(key: RouteKey): Record<string, string> | undefined {
  if (hreflangExcluded.has(key)) return undefined;

  const languages: Record<string, string> = {};
  for (const l of locales) {
    const href = routeUrl(key, l);
    if (href !== null) languages[l] = href;
  }
  if (Object.keys(languages).length < 2) return undefined;

  const fallback = routeUrl(key, defaultLocale);
  if (fallback !== null) languages["x-default"] = fallback;
  return languages;
}

const CAR_RENTAL_DATA_FILES = [
  "src/lib/data/car-rental.ts",
  "src/lib/data/car-rental.en.ts",
];
const CAR_RENTAL_FALLBACK = "2026-06-09";

function toYmd(value: string | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().split("T")[0];
}

async function getCarRentalUrls(): Promise<MetadataRoute.Sitemap> {
  try {
    const lastModified =
      gitLastModified(CAR_RENTAL_DATA_FILES) ?? CAR_RENTAL_FALLBACK;

    const entries: MetadataRoute.Sitemap = [];
    for (const locale of locales) {
      for (const id of vehicleIds) {
        const slugs = carRentalSlugs[id];
        entries.push({
          url: carRentalUrl(slugs[locale], locale),
          lastModified,
          alternates: {
            languages: {
              ...Object.fromEntries(
                locales.map((l) => [l, carRentalUrl(slugs[l], l)]),
              ),
              "x-default": carRentalUrl(slugs[defaultLocale], defaultLocale),
            },
          },
        });
      }
    }
    return entries;
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticUrls: MetadataRoute.Sitemap = STATIC_ROUTES.flatMap((route) => {
    const lastModified = gitLastModified(route.files) ?? route.fallback;
    const languages = languagesFor(route.key);

    return locales.flatMap((locale: Locale) => {
      const href = routeUrl(route.key, locale);
      if (href === null) return [];
      return [
        {
          url: href,
          lastModified,
          ...(languages ? { alternates: { languages } } : {}),
        },
      ];
    });
  });

  let postUrls: MetadataRoute.Sitemap = [];
  try {
    const db = await getDb();
    const { posts: postsTable } = schema;
    const posts = await db
      .select({
        id: postsTable.id,
        locale: postsTable.locale,
        translationOf: postsTable.translationOf,
        slug: postsTable.slug,
        publishedAt: postsTable.publishedAt,
        updatedAt: postsTable.updatedAt,
      })
      .from(postsTable)
      .where(and(eq(postsTable.status, "published"), eq(postsTable.noindex, false), lte(postsTable.publishedAt, sql`now()`)));

    // An article and its translation share a group (the original's id), and
    // list each other as alternates, as the pages' own hreflang tags do.
    const groups = new Map<number, Partial<Record<Locale, string>>>();
    for (const p of posts) {
      const group = p.translationOf ?? p.id;
      groups.set(group, { ...groups.get(group), [p.locale]: postUrl(p.locale, p.slug) });
    }

    postUrls = posts.map((post) => {
      const versions = groups.get(post.translationOf ?? post.id) ?? {};
      const present = locales.filter((l) => versions[l]);
      const languages =
        present.length >= 2
          ? {
              ...Object.fromEntries(present.map((l) => [l, versions[l]!])),
              "x-default": versions[defaultLocale] ?? versions[present[0]]!,
            }
          : undefined;
      return {
        url: postUrl(post.locale, post.slug),
        lastModified:
          toYmd(post.updatedAt.toISOString()) ??
          toYmd(post.publishedAt?.toISOString()) ??
          new Date().toISOString().split("T")[0],
        ...(languages ? { alternates: { languages } } : {}),
      };
    });
  } catch {
    // fallback: don't crash if the database is unavailable
  }

  const carRentalUrls = await getCarRentalUrls();

  return [...staticUrls, ...postUrls, ...carRentalUrls];
}
