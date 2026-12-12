"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { attribute, SOURCE_COOKIE, STAFF_COOKIE, type Attribution } from "@/lib/visits/source";

/**
 * Tells /api/presence that someone is on the site, for "Đang xem ngay" and the
 * traffic tables in /admin/analytics. Every 30 s while the tab is visible, and
 * at once on each page change.
 *
 * A visit is one tab until it goes quiet for 5 minutes; after that the next
 * page view starts a new visit with the same source. The source of the latest
 * visit that had one (not "direct") also goes in a 30-day cookie, which the
 * booking and contact APIs read to tag the lead.
 *
 * Nothing here identifies the visitor: a random id per visit, no IP stored.
 */

const PING_MS = 30_000;
const QUIET_MS = 5 * 60_000;
const KEY = "dd_visit";

type State = Attribution & { id: string; landing: string; last: number };

const newId = () => {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 20);
};

function read(): State | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as State | null;
  } catch {
    return null;
  }
}

function write(s: State) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

const hasCookie = (name: string) => document.cookie.split("; ").some((c) => c.startsWith(`${name}=`));

function rememberSource(s: State) {
  if (s.source === "direct" && hasCookie(SOURCE_COOKIE)) return;
  const value = encodeURIComponent(JSON.stringify({ source: s.source, refHost: s.refHost, campaign: s.campaign, landing: s.landing }));
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SOURCE_COOKIE}=${value}; Path=/; Max-Age=${30 * 86400}; SameSite=Lax${secure}`;
}

function current(path: string): State {
  const now = Date.now();
  const prev = read();
  if (prev && now - prev.last < QUIET_MS) return { ...prev, last: now };
  // New tab session: work out the source. A quiet tab coming back keeps its source.
  const src = prev ?? attribute(document.referrer, location.search, location.hostname, navigator.userAgent);
  const s: State = { source: src.source, refHost: src.refHost, campaign: src.campaign, id: newId(), landing: path, last: now };
  if (!prev) rememberSource(s);
  return s;
}

function ping(path: string) {
  if (document.visibilityState !== "visible") return;
  const s = current(path);
  write(s);
  fetch("/api/presence", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: s.id, path, landing: s.landing, source: s.source, refHost: s.refHost, campaign: s.campaign }),
    keepalive: true,
  }).catch(() => {});
}

export function VisitBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (hasCookie(STAFF_COOKIE) || navigator.webdriver) return;
    // The browser's URL, not the internal route: the proxy rewrites Vietnamese paths.
    const path = () => location.pathname;
    ping(path());
    const timer = setInterval(() => ping(path()), PING_MS);
    const onVisible = () => document.visibilityState === "visible" && ping(path());
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pathname]);

  return null;
}
