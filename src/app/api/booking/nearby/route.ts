import { NextRequest, NextResponse } from "next/server";
import { haversineKm } from "@/features/dat-xe/estimate";
import { isServiceCoordinate } from "@/features/dat-xe/validate";

/**
 * Places to eat, sleep or see near a stop, from OpenStreetMap via Nominatim.
 *
 * These are OSM listings, not places the company has vetted or partners with;
 * the wizard says so beside the list. Nominatim's policy (one request a second,
 * identifying User-Agent) is respected: one search per click, cached a day, and
 * a single wider retry only when the close search finds too little.
 */
const NOMINATIM = process.env.NOMINATIM_URL ?? "https://nominatim.openstreetmap.org";
const USER_AGENT = "DVDL Dai Duong booking (https://www.dvdldaiduong.com)";

const QUERY = { food: "restaurant", hotel: "hotel", sight: "attraction" } as const;
type Kind = keyof typeof QUERY;

type Hit = { lat: string; lon: string; name?: string; display_name: string; type?: string };

async function searchBox(kind: Kind, lat: number, lng: number, deg: number, lang: string) {
  const params = new URLSearchParams({
    q: QUERY[kind],
    format: "jsonv2",
    limit: "15",
    bounded: "1",
    viewbox: `${lng - deg},${lat + deg},${lng + deg},${lat - deg}`,
    "accept-language": lang,
  });
  const res = await fetch(`${NOMINATIM}/search?${params}`, {
    headers: { "User-Agent": USER_AGENT },
    next: { revalidate: 86_400 },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);
  return ((await res.json()) as Hit[]).filter((h) => h.name && h.name.trim());
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  const kind = params.get("kind") as Kind;
  const lang = params.get("lang") === "en" ? "en" : "vi";
  if (!isServiceCoordinate(lat, lng) || !(kind in QUERY)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  try {
    // About 3km first. Out in the countryside OSM has few listings, so widen:
    // about 13km for food and sights, about 27km for hotels (an overnight stop
    // can be the nearest town).
    let hits = await searchBox(kind, lat, lng, 0.025, lang);
    if (hits.length < 3) {
      await new Promise((r) => setTimeout(r, 1_100));
      hits = await searchBox(kind, lat, lng, kind === "hotel" ? 0.25 : 0.12, lang);
    }
    const seen = new Set<string>();
    const places = hits
      .map((h) => {
        const p = { name: h.name!.trim(), lat: Number(h.lat), lng: Number(h.lon) };
        const street = h.display_name.split(",").slice(1, 3).map((s) => s.trim()).join(", ");
        return { ...p, address: street, km: Math.round(haversineKm([lat, lng], [p.lat, p.lng]) * 10) / 10 };
      })
      .filter((p) => (seen.has(p.name) ? false : (seen.add(p.name), true)))
      .sort((a, b) => a.km - b.km)
      .slice(0, 8);
    return NextResponse.json({ places });
  } catch (error) {
    console.error("Booking nearby error:", error);
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}
