import { NextRequest } from "next/server";
import { and, isNotNull, lt, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { isVisitSource } from "@/lib/visits/source";
import { deviceOf, geoOf, isBot } from "@/lib/visits/request";

/**
 * Heartbeat from src/features/visit-beacon.tsx: one upsert per call keeps the
 * visit's row fresh. Always answers 204, whatever happens, so the beacon never
 * has anything to show or retry.
 */

const done = () => new Response(null, { status: 204 });
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isPath = (p: string) => p.startsWith("/") && !p.startsWith("//");

const VISIT_DAYS = 400;
const LEAD_IP_DAYS = 90;

export async function POST(request: NextRequest) {
  const ua = request.headers.get("user-agent") ?? "";
  if (isBot(ua)) return done();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return done();
  }
  const id = str(body.id, 40);
  const path = str(body.path, 200);
  const landing = str(body.landing, 200) || path;
  if (!/^[a-z0-9]{12,40}$/.test(id) || !isPath(path) || !isPath(landing) || !isVisitSource(body.source)) return done();

  const { visits, leads } = schema;
  try {
    const db = await getDb();
    await db
      .insert(visits)
      .values({
        id,
        landing,
        path,
        source: body.source,
        refHost: str(body.refHost, 100) || null,
        campaign: str(body.campaign, 100) || null,
        device: deviceOf(ua),
        ...geoOf(request),
      })
      .onConflictDoUpdate({
        target: visits.id,
        set: {
          lastSeen: sql`now()`,
          pages: sql`${visits.pages} + (case when ${visits.path} <> excluded.path then 1 else 0 end)`,
          path: sql`excluded.path`,
        },
      });

    // Housekeeping on about one call in 500, instead of a cron job.
    if (Math.random() < 0.002) {
      await db.delete(visits).where(lt(visits.startedAt, sql`now() - make_interval(days => ${VISIT_DAYS})`));
      await db
        .update(leads)
        .set({ ip: null })
        .where(and(isNotNull(leads.ip), lt(leads.createdAt, sql`now() - make_interval(days => ${LEAD_IP_DAYS})`)));
    }
  } catch (error) {
    console.error("presence:", error);
  }
  return done();
}
