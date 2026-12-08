import { NextRequest, NextResponse } from "next/server";
import { isServiceCoordinate } from "@/features/dat-xe/validate";

/**
 * Place search and reverse lookup for the booking map, via OpenStreetMap's
 * Nominatim.
 *
 * Nominatim's usage policy: identify the app in the User-Agent, at most one
 * request a second, and no search-as-you-type. The wizard therefore searches
 * only when the visitor presses the search button, and results are cached.
 * https://operations.osmfoundation.org/policies/nominatim/
 */
const NOMINATIM = process.env.NOMINATIM_URL ?? "https://nominatim.openstreetmap.org";
const USER_AGENT = "DVDL Dai Duong booking (https://www.dvdldaiduong.com)";

// Bias results towards Đắk Lắk and its neighbours without excluding the rest.
const VIEWBOX = "106.8,14.2,109.5,11.5";

type NominatimPlace = { lat: string; lon: string; display_name: string; name?: string };

/** "Thác Dray Nur, Kuôp, Xã Ea Na, Tỉnh Đắk Lắk, Việt Nam" → first three parts, no country. */
function shortName(place: NominatimPlace): string {
  const parts = place.display_name
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && !/^\d+$/.test(s) && s !== "Việt Nam" && s !== "Vietnam");
  return parts.slice(0, 3).join(", ") || place.name || place.display_name;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const lang = params.get("lang") === "en" ? "en" : "vi";
  const q = params.get("q")?.trim() ?? "";
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));

  let target: string;
  if (q) {
    if (q.length < 2 || q.length > 120) {
      return NextResponse.json({ error: "bad_query" }, { status: 400 });
    }
    const search = new URLSearchParams({
      q,
      format: "jsonv2",
      limit: "6",
      countrycodes: "vn",
      viewbox: VIEWBOX,
      "accept-language": lang,
    });
    target = `${NOMINATIM}/search?${search}`;
  } else if (isServiceCoordinate(lat, lng)) {
    const reverse = new URLSearchParams({
      lat: lat.toFixed(5),
      lon: lng.toFixed(5),
      format: "jsonv2",
      zoom: "17",
      "accept-language": lang,
    });
    target = `${NOMINATIM}/reverse?${reverse}`;
  } else {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  try {
    const res = await fetch(target, {
      headers: { "User-Agent": USER_AGENT },
      next: { revalidate: 86_400 },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    const data = (await res.json()) as NominatimPlace | NominatimPlace[] | { error: string };
    const places = (Array.isArray(data) ? data : "lat" in data ? [data] : []).map((p) => ({
      name: shortName(p),
      lat: Number(p.lat),
      lng: Number(p.lon),
    }));
    return NextResponse.json({ places });
  } catch (error) {
    console.error("Booking geocode error:", error);
    return NextResponse.json({ error: "geocoder_unavailable" }, { status: 502 });
  }
}
