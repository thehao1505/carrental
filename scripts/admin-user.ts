/**
 * Create a staff account for /admin, or reset its password if the email exists.
 *
 *   npm run admin:user -- <email> "<Tên hiển thị>"
 *
 * Asks for the password on the terminal (not echoed to history).
 * Local PGlite: stop `npm run dev` first; two processes can't share it.
 */
import { createInterface } from "node:readline/promises";
import { eq } from "drizzle-orm";
import { getDb, schema } from "../src/db/client";
import { hashPassword } from "../src/lib/admin/password";

async function main() {
  const [email, ...nameParts] = process.argv.slice(2);
  if (!email || !email.includes("@")) {
    console.error('Usage: npm run admin:user -- <email> "<name>"');
    process.exit(1);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const password = process.env.ADMIN_PASSWORD || (await rl.question("Password (min 10 chars): "));
  rl.close();
  if (password.length < 10) {
    console.error("Password must be at least 10 characters.");
    process.exit(1);
  }

  const db = await getDb();
  const { users } = schema;
  const normalized = email.trim().toLowerCase();
  const passwordHash = await hashPassword(password);
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, normalized)).limit(1);
  if (existing) {
    await db
      .update(users)
      .set({ passwordHash, passwordChangedAt: new Date(), ...(nameParts.length ? { name: nameParts.join(" ") } : {}) })
      .where(eq(users.id, existing.id));
    console.log(`Password reset for ${normalized}`);
  } else {
    await db.insert(users).values({ email: normalized, name: nameParts.join(" ") || normalized, passwordHash });
    console.log(`Created ${normalized}`);
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
