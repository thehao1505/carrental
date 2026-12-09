/**
 * Apply the SQL migrations in drizzle/ to the database in DATABASE_URL
 * (Neon or Supabase/plain Postgres). Local PGlite applies them by itself when
 * the dev server starts.
 *
 *   DATABASE_URL=... npm run db:migrate
 *
 * For Supabase, the direct or session-mode URL (port 5432) is the safer
 * choice for migrations; the app itself uses the transaction pooler (6543).
 */
import { isNeonUrl, sslFor } from "../src/db/client";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (isNeonUrl(url)) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    const { migrate } = await import("drizzle-orm/neon-http/migrator");
    await migrate(drizzle(neon(url)), { migrationsFolder: "drizzle" });
  } else {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const client = postgres(url, { prepare: false, max: 1, ...sslFor(url) });
    await migrate(drizzle(client), { migrationsFolder: "drizzle" });
    await client.end();
  }
  console.log("Migrations applied.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
