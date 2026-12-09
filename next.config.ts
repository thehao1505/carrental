import type { NextConfig } from "next";

/**
 * A static allowlist CSP, not a per-request nonce. A nonce has to be read with
 * `headers()` in the layout, which opts every route into dynamic rendering and
 * leaves the CDN nothing to cache (`private, no-store` on every page). The only
 * scripts we add are GTM and what GTM loads, so a host allowlist covers them.
 *
 * Google tag hosts below are what the GTM-KK22VG58 container loads (GA4,
 * Google Ads conversion + remarketing). Add a host here when a new tag in GTM
 * needs one — the browser console reports the blocked URL.
 */
const googleTagHosts = [
  "https://www.googletagmanager.com",
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://analytics.google.com",
  "https://www.googleadservices.com",
  "https://googleadservices.com",
  "https://googleads.g.doubleclick.net",
  "https://*.doubleclick.net",
  "https://pagead2.googlesyndication.com",
  "https://adservice.google.com",
  "https://www.google.com",
  // Ads remarketing and GA audiences pixels go to the visitor's country domain.
  "https://www.google.com.vn",
].join(" ");

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${googleTagHosts}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  // OpenStreetMap tiles for the booking map (/dat-xe).
  `img-src 'self' data: blob: https://cdn.sanity.io https://*.public.blob.vercel-storage.com https://tile.openstreetmap.org ${googleTagHosts}`,
  "frame-src https://www.google.com https://maps.google.com https://www.googletagmanager.com https://td.doubleclick.net",
  `connect-src 'self' ${googleTagHosts}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // Local dev database (src/db/client.ts). Loads WASM at runtime, so keep it out of the bundle.
  // postgres: the Supabase driver. Bundled, the proxy picks its edge build and hangs.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  // `next dev` only: let other machines on the tailnet load dev assets/HMR.
  allowedDevOrigins: ["100.73.22.78", "100.82.125.107", "tridentitys-macbook-air", "192.168.1.3", "tridentitys-macbook-air-1", "tridentitys-macbook-air-1.tail7dcd41.ts.net"],
  async redirects() {
    return [
      {
        source: "/thue-xe/thuexe-4-cho",
        destination: "/thue-xe/thue-xe-4-cho",
        permanent: true,
      },
      {
        source: "/thue-xe/thuexe-7-cho",
        destination: "/thue-xe/thue-xe-7-cho",
        permanent: true,
      },
      {
        source: "/thue-xe/thuexe-16-cho",
        destination: "/thue-xe/thue-xe-16-cho",
        permanent: true,
      },
      {
        source: "/thue-xe/thuexe-29-cho",
        destination: "/thue-xe/thue-xe-29-cho",
        permanent: true,
      },
      {
        source: "/thue-xe/thuexe-45-cho",
        destination: "/thue-xe/thue-xe-45-cho",
        permanent: true,
      },
      {
        source: "/thue-xe/thuexe-limousine",
        destination: "/thue-xe/thue-xe-limousine",
        permanent: true,
      },
      {
        source: "/thue-xe-du-lich-dak-lak",
        destination: "/thue-xe/du-lich-dak-lak",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      // Posts imported with --keep-sanity-urls only; drop once every image is on Blob.
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
      // Images uploaded in /admin (src/lib/admin/storage.ts).
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 400],
    // 90 is for the home hero's cabin photos, which are small at the source.
    qualities: [75, 90],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
  },
  async headers() {
    const securityHeaders = [
      {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      },
      {
        key: "Permissions-Policy",
        value:
          'camera=(), microphone=(), geolocation=(), payment=(), usb=(), autoplay=(), attribution-reporting=(), display-capture=(), fullscreen=(self "https://www.google.com")',
      },
      {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin",
      },
      {
        key: "X-Frame-Options",
        value: "SAMEORIGIN",
      },
      {
        key: "X-Content-Type-Options",
        value: "nosniff",
      },
      {
        key: "Content-Security-Policy",
        value: contentSecurityPolicy,
      },
    ];

    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/_next/static/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/_next/image(.*)",
        headers: securityHeaders,
      },
      {
        source: "/images/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
