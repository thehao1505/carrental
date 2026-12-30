import "server-only";
import type { NextRequest } from "next/server";
import { parseSourceCookie, SOURCE_COOKIE } from "./source";

/**
 * What the request itself says about the visitor. Caddy (deploy/Caddyfile) puts
 * the client IP in x-forwarded-for. Location comes only from a CDN in front:
 * Cloudflare's cf-ipcountry (plus cf-region-code / cf-ipcity with its "visitor
 * location headers" transform), or x-vercel-ip-* on Vercel (city names are
 * URL-encoded). Served straight from the VPS, these are absent and stay null.
 *
 * Mobile carriers route many subscribers through gateways in Hà Nội and
 * TP.HCM, so a 4G visitor's city is often the gateway's, not theirs.
 */

const header = (req: NextRequest, name: string, max = 80) => {
  const v = req.headers.get(name);
  if (!v) return null;
  try {
    return decodeURIComponent(v).trim().slice(0, max) || null;
  } catch {
    return v.trim().slice(0, max) || null;
  }
};

export type Geo = { country: string | null; region: string | null; city: string | null };

export function geoOf(req: NextRequest): Geo {
  return {
    country: header(req, "cf-ipcountry", 2) ?? header(req, "x-vercel-ip-country", 2),
    region: header(req, "cf-region-code", 10) ?? header(req, "x-vercel-ip-country-region", 10),
    city: header(req, "cf-ipcity") ?? header(req, "x-vercel-ip-city"),
  };
}

export function ipOf(req: NextRequest): string | null {
  const first = (req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "").split(",")[0].trim();
  return /^[0-9a-f.:]{3,45}$/i.test(first) ? first : null;
}

export const isBot = (ua: string) =>
  !ua || /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|chrome-lighthouse|gtmetrix|monitor|curl|wget|python|axios|node-fetch/i.test(ua);

export const deviceOf = (ua: string): "mobile" | "desktop" => (/Mobi|Android|iPhone|iPad|iPod/i.test(ua) ? "mobile" : "desktop");

/** The visitor details stored with a lead (see the leads columns in src/db/schema.ts). */
export function leadVisitInfo(req: NextRequest) {
  const src = parseSourceCookie(req.cookies.get(SOURCE_COOKIE)?.value);
  return {
    ip: ipOf(req),
    ...geoOf(req),
    visitSource: src?.source ?? null,
    visitRefHost: src?.refHost ?? null,
    visitCampaign: src?.campaign ?? null,
    visitLanding: src?.landing || null,
  };
}
export type LeadVisitInfo = ReturnType<typeof leadVisitInfo>;
