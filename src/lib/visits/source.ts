/**
 * Where a visit came from, worked out in the browser from document.referrer and
 * the landing URL's query string. Pure so the beacon (client) and the API
 * (server, to re-check what it's sent) share it.
 *
 * Google doesn't pass the search terms, so "google" is as far as it goes;
 * Search Console has the keywords in aggregate.
 */

export const visitSources = [
  "google_ads",
  "google",
  "coccoc",
  "bing",
  "facebook",
  "zalo",
  "tiktok",
  "youtube",
  "ai",
  "other",
  "direct",
] as const;
export type VisitSource = (typeof visitSources)[number];

export const isVisitSource = (v: unknown): v is VisitSource => visitSources.includes(v as VisitSource);

export type Attribution = { source: VisitSource; refHost: string | null; campaign: string | null };

// First match wins: the AI hosts go before google.* so gemini.google.com counts as AI.
const hostRules: [RegExp, VisitSource][] = [
  [/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/, "ai"],
  [/(^|\.)google\.[a-z.]+$|^com\.google\.android\.googlequicksearchbox$/, "google"],
  [/(^|\.)coccoc\.com$/, "coccoc"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)(facebook\.com|fb\.com|messenger\.com|instagram\.com)$/, "facebook"],
  [/(^|\.)zalo\.(me|vn)$|(^|\.)zaloapp\.com$/, "zalo"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
];

const utmRules: [RegExp, VisitSource][] = [
  [/^google$/, "google"],
  [/^(facebook|fb|instagram|ig|messenger)$/, "facebook"],
  [/^zalo/, "zalo"],
  [/^tiktok/, "tiktok"],
  [/^youtube/, "youtube"],
  [/^coccoc/, "coccoc"],
  [/^(chatgpt|openai|perplexity|claude|gemini|copilot)/, "ai"],
];

const clip = (s: string | null | undefined, max = 100) => (s ? s.trim().slice(0, max) || null : null);

/**
 * @param referrer document.referrer (may be empty)
 * @param search   location.search of the landing page
 * @param ownHost  location.hostname; a referrer from our own site isn't a source
 * @param ua       navigator.userAgent: links opened inside the Zalo or Facebook
 *                 apps usually arrive with no referrer, but their in-app
 *                 browsers say who they are
 */
export function attribute(referrer: string, search: string, ownHost: string, ua = ""): Attribution {
  const q = new URLSearchParams(search);
  const campaign = clip(q.get("utm_campaign"));
  let refHost: string | null = null;
  try {
    refHost = referrer ? new URL(referrer).hostname.replace(/^www\./, "").toLowerCase() : null;
  } catch {
    refHost = null;
  }
  if (refHost && refHost === ownHost.replace(/^www\./, "").toLowerCase()) refHost = null;

  // Ad clicks first: Google Ads appends one of these ids to the landing URL.
  const medium = (q.get("utm_medium") ?? "").toLowerCase();
  const utmSource = (q.get("utm_source") ?? "").toLowerCase().trim();
  if (q.has("gclid") || q.has("gbraid") || q.has("wbraid") || (utmSource === "google" && /cpc|ppc|paid/.test(medium))) {
    return { source: "google_ads", refHost, campaign };
  }
  if (utmSource) {
    const hit = utmRules.find(([re]) => re.test(utmSource));
    return { source: hit ? hit[1] : "other", refHost: refHost ?? clip(utmSource), campaign };
  }
  if (q.has("fbclid")) return { source: "facebook", refHost, campaign };
  if (refHost) {
    const hit = hostRules.find(([re]) => re.test(refHost!));
    return { source: hit ? hit[1] : "other", refHost, campaign };
  }
  if (/\bZalo\b/i.test(ua)) return { source: "zalo", refHost: null, campaign };
  if (/FBAN|FBAV|FB_IAB|Instagram/.test(ua)) return { source: "facebook", refHost: null, campaign };
  return { source: "direct", refHost: null, campaign };
}

/** First-party cookie holding the last non-direct source, read by the form APIs. */
export const SOURCE_COOKIE = "dd_src";
/** Set on staff browsers at /admin login so their own browsing isn't counted. */
export const STAFF_COOKIE = "dd_staff";

export type SourceCookie = Attribution & { landing: string };

export function parseSourceCookie(raw: string | undefined): SourceCookie | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(decodeURIComponent(raw)) as Record<string, unknown>;
    if (!isVisitSource(v.source)) return null;
    const str = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max) || null : null);
    return { source: v.source, refHost: str(v.refHost, 100), campaign: str(v.campaign, 100), landing: str(v.landing, 200) ?? "" };
  } catch {
    return null;
  }
}
