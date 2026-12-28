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
 * It also reports taps on contact buttons (tel: and zalo.me links, the copy
 * button, or copying the number by hand) to /api/contact-click.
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

// ---------- contact taps ----------

const PHONE_DIGITS = "941437070";
type ContactKind = "call" | "zalo" | "copy";

/** Which button it was: an ancestor's data-track wins, then the page landmark. */
function placementOf(el: Element): string {
  const tagged = el.closest<HTMLElement>("[data-track]");
  if (tagged?.dataset.track) return tagged.dataset.track;
  if (el.closest("footer")) return "footer";
  if (el.closest("header")) return "header";
  return "page";
}

let lastSent = { key: "", at: 0 };

/** Tells /api/contact-click; sendBeacon survives the tel:/Zalo navigation that follows. */
export function trackContact(kind: ContactKind, placement: string) {
  if (hasCookie(STAFF_COOKIE) || navigator.webdriver) return;
  const path = location.pathname;
  // A double tap, or a copy button that also fires the copy event, counts once.
  const key = `${kind}|${path}`;
  const now = Date.now();
  if (key === lastSent.key && now - lastSent.at < 2000) return;
  lastSent = { key, at: now };
  const s = read();
  const body = JSON.stringify({ kind, placement, path, visitId: s?.id, source: s?.source });
  try {
    if (navigator.sendBeacon?.("/api/contact-click", body)) return;
  } catch {}
  fetch("/api/contact-click", { method: "POST", body, keepalive: true }).catch(() => {});
}

function onClick(e: MouseEvent) {
  const el = e.target instanceof Element ? e.target.closest("a[href], [data-copy-phone]") : null;
  if (!el) return;
  if (el.hasAttribute("data-copy-phone")) return; // the button calls trackContact itself
  const href = el.getAttribute("href") ?? "";
  if (/^tel:/i.test(href)) trackContact("call", placementOf(el));
  else if (/^https?:\/\/(www\.)?zalo\.me\//i.test(href)) trackContact("zalo", placementOf(el));
}

/** The visitor copying the number by hand (select + copy, or long-press on a phone). */
function onCopy() {
  const sel = document.getSelection();
  const text = sel?.toString() ?? "";
  if (!text.replace(/\D/g, "").includes(PHONE_DIGITS)) return;
  const node = sel?.anchorNode;
  const el = node instanceof Element ? node : node?.parentElement;
  trackContact("copy", el ? placementOf(el) : "page");
}

export function VisitBeacon() {
  useEffect(() => {
    document.addEventListener("click", onClick, true);
    document.addEventListener("copy", onCopy);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("copy", onCopy);
    };
  }, []);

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
