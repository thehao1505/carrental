import { jwtVerify, SignJWT } from "jose";

/**
 * The admin session is a signed JWT in an httpOnly cookie. This file has no
 * Next or Node imports so src/proxy.ts can verify the cookie too.
 */

export const SESSION_COOKIE = "admin_session";
export const SESSION_DAYS = 30;

export type SessionPayload = { uid: number; name: string };
export type VerifiedSession = SessionPayload & { /** Issued-at, in seconds. */ iat: number };

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value) {
    if (process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview") {
      throw new Error("AUTH_SECRET is not set");
    }
    return new TextEncoder().encode("dev-only-secret-do-not-use-in-production");
  }
  return new TextEncoder().encode(value);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<VerifiedSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (typeof payload.uid !== "number" || typeof payload.name !== "string" || typeof payload.iat !== "number") return null;
    return { uid: payload.uid, name: payload.name, iat: payload.iat };
  } catch {
    return null;
  }
}
