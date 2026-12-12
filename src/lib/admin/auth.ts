import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { SESSION_COOKIE, SESSION_DAYS, signSession, verifySession, type SessionPayload } from "./session-token";
import { STAFF_COOKIE } from "@/lib/visits/source";

/**
 * The signed cookie, checked against the database: the account must still
 * exist, and the cookie must be newer than the last password change, so
 * changing the password signs out every other device. The proxy only checks
 * the signature; this is the real gate.
 */
export async function getSession(): Promise<SessionPayload | null> {
  return sessionFor((await cookies()).get(SESSION_COOKIE)?.value);
}

/**
 * Memoised per request and per cookie: the panel layout and the page both ask,
 * and each lookup is a round trip to the database. Keyed on the cookie value
 * so a session started mid-request isn't answered from the old lookup.
 */
const sessionFor = cache(async (token: string | undefined): Promise<SessionPayload | null> => {
  const session = await verifySession(token);
  if (!session) return null;
  const db = await getDb();
  const [user] = await db
    .select({ name: schema.users.name, changedAt: schema.users.passwordChangedAt })
    .from(schema.users)
    .where(eq(schema.users.id, session.uid))
    .limit(1);
  if (!user || session.iat < Math.floor(user.changedAt.getTime() / 1000)) return null;
  return { uid: session.uid, name: user.name };
});

/**
 * Every admin page and server action calls this, not just the proxy: a server
 * action is a POST to whatever page it lives on, so the proxy alone is not a
 * reliable gate.
 */
export async function requireUser(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function startSession(payload: SessionPayload) {
  const store = await cookies();
  store.set(SESSION_COOKIE, await signSession(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  // Not a credential: tells the visit counter this browser is staff's (src/features/visit-beacon.tsx).
  store.set(STAFF_COOKIE, "1", { sameSite: "lax", path: "/", maxAge: 400 * 24 * 60 * 60 });
}

export async function endSession() {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { path: "/admin", maxAge: 0 });
}
