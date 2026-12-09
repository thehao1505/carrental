import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

/**
 * One database handle for the whole app.
 *
 * Production (and any machine with DATABASE_URL) talks to Neon Postgres over
 * HTTP, which suits serverless functions: no connection pool to exhaust.
 * Local development without DATABASE_URL runs PGlite, an in-process Postgres
 * stored in .data/pglite, and applies the migrations in drizzle/ on start, so
 * `npm run dev` works with no setup at all.
 */

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const globalForDb = globalThis as unknown as { __db?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    return drizzle(neon(url), { schema }) as unknown as Db;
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
