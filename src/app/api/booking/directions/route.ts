import { NextRequest, NextResponse } from "next/server";
import { isServiceCoordinate, MAX_POINTS } from "@/features/dat-xe/validate";
import { driveMinutes } from "@/features/dat-xe/itinerary";

/**
 * Road distance and route line for the booking map.
 *
 * Proxied rather than called from the browser so the CSP keeps connect-src at
 * 'self', and so the router can be swapped (self-hosted OSRM, a paid API)
 * without touching the client. The public OSRM demo server is fine for this
 * site's traffic; responses are cached for a day per itinerary.
 */
const OSRM = process.env.OSRM_URL ?? "https://router.project-osrm.org";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  const { points, roundTrip } = (body ?? {}) as { points?: unknown; roundTrip?: unknown };
  if (
    !Array.isArray(points) ||
    points.length < 2 ||
    points.length > MAX_POINTS ||
    !points.every((p) => Array.isArray(p) && isServiceCoordinate(p[0], p[1]))
  ) {
    return NextResponse.json({ error: "bad_points" }, { status: 400 });
  }

  const stops = (points as [number, number][]).map(([lat, lng]) => [lat, lng] as const);
  if (roundTrip === true) stops.push(stops[0]);
  const coords = stops.map(([lat, lng]) => `${lng.toFixed(5)},${lat.toFixed(5)}`).join(";");

  try {
    // The public OSRM server drops the odd request; one retry before giving up.
    const url = `${OSRM}/route/v1/driving/${coords}?overview=simplified&geometries=geojson`;
    const get = () => fetch(url, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(8_000) });
    const res = await get().catch(() => get());
    if (!res.ok) throw new Error(`OSRM ${res.status}`);
    const data = (await res.json()) as {
      code: string;
      routes?: {
        distance: number;
        duration: number;
        legs: { distance: number; duration: number }[];
        geometry: { coordinates: [number, number][] };
      }[];
    };
    const route = data.routes?.[0];
    if (data.code !== "Ok" || !route) throw new Error(`OSRM ${data.code}`);

    return NextResponse.json({
      km: Math.round(route.distance / 100) / 10,
      hours: Math.round(route.duration / 360) / 10,
      // Per-leg distance and padded drive time, for the timed itinerary.
      legs: route.legs.map((l) => ({
        km: Math.round(l.distance / 100) / 10,
        minutes: driveMinutes(l.duration),
      })),
      // Leaflet wants [lat, lng]; GeoJSON gives [lng, lat].
      line: route.geometry.coordinates.map(([lng, lat]) => [
        Math.round(lat * 1e5) / 1e5,
        Math.round(lng * 1e5) / 1e5,
      ]),
    });
  } catch (error) {
    console.error("Booking directions error:", error);
    return NextResponse.json({ error: "router_unavailable" }, { status: 502 });
  }
}
