import { NextRequest } from "next/server";
import { lt, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { contactKinds, type ContactKind } from "@/db/schema";
import { isVisitSource } from "@/lib/visits/source";
import { deviceOf, isBot } from "@/lib/visits/request";

/**
 * One tap on a contact button (call, Zalo, copy the number), sent by
 * src/features/visit-beacon.tsx with navigator.sendBeacon. Always answers 204.
 */

const done = () => new Response(null, { status: 204 });
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isPath = (p: string) => p.startsWith("/") && !p.startsWith("//");
const isKind = (v: unknown): v is ContactKind => contactKinds.includes(v as ContactKind);

const KEEP_DAYS = 400;

export async function POST(request: NextRequest) {
  const ua = request.headers.get("user-agent") ?? "";
  if (isBot(ua)) return done();

  let body: Record<string, unknown>;
  try {
    // sendBeacon posts text/plain, so read the text and parse it ourselves.
    body = JSON.parse(await request.text()) as Record<string, unknown>;
  } catch {
    return done();
  }
  const path = str(body.path, 200);
  const placement = str(body.placement, 30);
  const visitId = str(body.visitId, 40);
  if (!isKind(body.kind) || !isPath(path) || !/^[a-z-]{1,30}$/.test(placement)) return done();

  const { contactClicks } = schema;
  try {
    const db = await getDb();
    await db.insert(contactClicks).values({
      kind: body.kind,
      path,
      placement,
      visitId: /^[a-z0-9]{12,40}$/.test(visitId) ? visitId : null,
      source: isVisitSource(body.source) ? body.source : null,
      device: deviceOf(ua),
    });
    if (Math.random() < 0.002) {
      await db.delete(contactClicks).where(lt(contactClicks.at, sql`now() - make_interval(days => ${KEEP_DAYS})`));
    }
  } catch (error) {
    console.error("contact-click:", error);
  }
  return done();
}
