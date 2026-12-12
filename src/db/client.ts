import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

/**
 * One database handle for the whole app.
 *
 * With DATABASE_URL set, it connects to that Postgres: Neon URLs go over
 * Neon's HTTP driver; anything else (Supabase, plain Postgres) over
 * postgres-js. For Supabase on Vercel use the pooler URL in transaction mode
 * (port 6543); prepared statements are off because that pooler can't keep them.
 * Local development without DATABASE_URL runs PGlite, an in-process Postgres
 * stored in .data/pglite, and applies the migrations in drizzle/ on start, so
 * `npm run dev` works with no setup at all.
 */

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export const isNeonUrl = (url: string) => /\.neon\.tech\b/.test(url);

/** Supabase accepts plain connections; always encrypt unless the URL says otherwise. */
export const sslFor = (url: string) =>
  /supabase\.(com|co)\b/.test(url) && !/[?&]sslmode=/.test(url) ? { ssl: "require" as const } : {};

const globalForDb = globalThis as unknown as { __db?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    if (isNeonUrl(url)) {
      const { neon } = await import("@neondatabase/serverless");
      const { drizzle } = await import("drizzle-orm/neon-http");
      return drizzle(neon(url), { schema }) as unknown as Db;
    }
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    // A few connections per serverless instance; the Supabase pooler multiplexes them.
    // max_pipeline: 1 — with every connection busy, postgres-js otherwise sends the
    // next query down a busy one (pipelining). Supavisor in transaction mode can
    // lose the reply to a pipelined query, and the request hangs until Vercel kills
    // it (/admin/analytics runs 4 queries at once: 300 s timeout). Queue instead.
    return drizzle(postgres(url, { prepare: false, max: 3, max_pipeline: 1, ...sslFor(url) }), { schema }) as unknown as Db;
  }

  if (process.env.NODE_ENV === "production" && !process.env.ALLOW_PGLITE) {
    throw new Error("DATABASE_URL is not set");
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const { join } = await import("node:path");
  const { mkdirSync } = await import("node:fs");
  const dataDir = join(process.cwd(), ".data");
  mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(join(dataDir, "pglite"));
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: join(process.cwd(), "drizzle") });
  return db as unknown as Db;
}

/**
 * The shared handle. Kept on globalThis so dev hot reloads and the proxy reuse
 * one PGlite instance (two instances on one data directory corrupt it).
 */
export function getDb(): Promise<Db> {
  globalForDb.__db ??= connect().catch((error) => {
    globalForDb.__db = undefined;
    throw error;
  });
  return globalForDb.__db;
}

export { schema };
