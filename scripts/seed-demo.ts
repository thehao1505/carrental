/**
 * Fills the LOCAL dev database with ~300 fake leads over the past year so the
 * /admin pages and charts have something to show. Refuses to run when
 * DATABASE_URL is set, so it can never touch production.
 *
 *   npm run db:seed-demo
 */
import { getDb, schema } from "../src/db/client";
import { leadStatuses } from "../src/db/schema";

if (process.env.DATABASE_URL) {
  console.error("Refusing to seed: DATABASE_URL is set (this script is for the local PGlite database only).");
  process.exit(1);
}

const pick = <T,>(a: readonly T[], w?: number[]) => {
  if (!w) return a[Math.floor(Math.random() * a.length)];
  let r = Math.random() * w.reduce((s, x) => s + x, 0);
  for (let i = 0; i < a.length; i++) if ((r -= w[i]) < 0) return a[i];
  return a[a.length - 1];
};

async function main() {
  const db = await getDb();
  const [user] = await db.select().from(schema.users).limit(1);
  const names = ["Nguyễn Văn An", "Trần Thị Bình", "Lê Hoàng", "Phạm Minh", "Hoàng Lan", "Võ Thành", "Đặng Hà", "Bùi Quang", "Đỗ Mai", "H'Nhi Êban"];
  const pages = ["/dat-xe", "/dat-xe", "/dat-xe", "/lien-he", "/", "/thue-xe/du-lich-dak-lak", "/tour-dak-lak", "/en/booking", "/thue-xe/dua-don-san-bay"];
  const vehicles = ["4-seat", "7-seat", "16-seat", "29-seat", "45-seat", "limousine"];
  const now = Date.now();
  let n = 0;
  for (let d = 365; d >= 0; d--) {
    const perDay = Math.random() < 0.35 ? 0 : Math.round(Math.random() * (d < 60 ? 2.5 : 1.4));
    for (let i = 0; i < perDay; i++) {
      const createdAt = new Date(now - d * 86_400_000 - Math.random() * 86_400_000);
      const page = pick(pages);
      const booking = page !== "/lien-he" && page !== "/" && Math.random() < 0.8;
      const status = d < 2 ? "new" : pick(leadStatuses, [1, 3, 3, 2, 4, 3]);
      const km = Math.round(20 + Math.random() * 500);
      const low = km * 9000 + 600000;
      const phone = `09${Math.floor(10000000 + Math.random() * 89999999)}`;
      const [c] = await db.insert(schema.customers).values({ name: pick(names), phone, createdAt }).returning({ id: schema.customers.id });
      const [lead] = await db
        .insert(schema.leads)
        .values({
          customerId: c.id,
          source: booking ? "booking" : "contact",
          status,
          locale: page.startsWith("/en") ? "en" : "vi",
          name: pick(names),
          phone,
          page,
          message: booking ? "" : "Cần báo giá thuê xe",
          vehicle: booking ? pick(vehicles, [3, 5, 2, 1, 1, 1]) : null,
          km: booking ? km : null,
          priceLow: booking ? low : null,
          priceHigh: booking ? Math.round(low * 1.2) : null,
          quotedPrice: status === "won" || status === "done" || status === "quoted" ? Math.round((low * 1.1) / 50000) * 50000 : null,
          emailSent: true,
          createdAt,
          updatedAt: createdAt,
        })
        .returning({ id: schema.leads.id });
      if (status !== "new" && user) {
        const wait = (5 + Math.random() * (Math.random() < 0.2 ? 600 : 90)) * 60_000;
        await db.insert(schema.leadActivities).values({ leadId: lead.id, userId: user.id, kind: "call", createdAt: new Date(createdAt.getTime() + wait) });
      }
      n++;
    }
  }
  console.log(`Seeded ${n} demo leads.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
