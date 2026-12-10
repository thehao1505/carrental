import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * The site's own data: staff accounts, the CRM (customers, leads and their
 * activity log) and the CMS (news posts). Every staff account can do
 * everything for now; roles come later.
 */

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  /** scrypt$<salt hex>$<hash hex>, see src/lib/admin/password.ts */
  passwordHash: text("password_hash").notNull(),
  /** Sessions issued before this moment are rejected (see src/lib/admin/auth.ts). */
  passwordChangedAt: timestamp("password_changed_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const customers = pgTable(
  "customers",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    /** Digits only, 0-prefixed for Vietnamese numbers. The dedupe key. */
    phone: text("phone"),
    email: text("email"),
    locale: text("locale").notNull().default("vi"),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("customers_phone_idx").on(t.phone), index("customers_email_idx").on(t.email)],
);

export const leadStatuses = ["new", "contacted", "quoted", "won", "done", "lost"] as const;
export type LeadStatus = (typeof leadStatuses)[number];

export const leadSources = ["booking", "contact"] as const;
export type LeadSource = (typeof leadSources)[number];

/** What the booking wizard sent that has no column of its own. */
export type LeadDetails = {
  tripType?: "oneWay" | "roundTrip";
  mode?: "simple" | "detailed";
  service?: "withCar" | "dropPick" | null;
  returnTime?: string;
  approximate?: boolean;
  dense?: boolean;
  stops?: {
    name: string;
    lat: number;
    lng: number;
    day: number | null;
    arrive: string;
    depart: string;
    stay: number;
    overnight: boolean;
    note: string;
  }[];
  back?: { day: number | null; time: string } | null;
  mapsUrl?: string;
};

export const leads = pgTable(
  "leads",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
    source: text("source").$type<LeadSource>().notNull(),
    status: text("status").$type<LeadStatus>().notNull().default("new"),
    locale: text("locale").notNull().default("vi"),
    /** Name and contact as typed on this request; the customer row may change later. */
    name: text("name").notNull(),
    phone: text("phone").notNull().default(""),
    email: text("email").notNull().default(""),
    message: text("message").notNull().default(""),
    /** Page the form was sent from (path only). */
    page: text("page").notNull().default(""),
    vehicle: text("vehicle"),
    passengers: integer("passengers"),
    startDate: text("start_date"),
    startTime: text("start_time"),
    endDate: text("end_date"),
    days: integer("days"),
    km: integer("km"),
    priceLow: integer("price_low"),
    priceHigh: integer("price_high"),
    /** The figure staff actually quoted, in VND. */
    quotedPrice: integer("quoted_price"),
    details: jsonb("details").$type<LeadDetails>().notNull().default({}),
    emailSent: boolean("email_sent").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("leads_status_idx").on(t.status),
    index("leads_created_idx").on(t.createdAt),
    index("leads_customer_idx").on(t.customerId),
  ],
);

export const activityKinds = ["note", "call", "zalo", "status", "quote"] as const;
export type ActivityKind = (typeof activityKinds)[number];

export const leadActivities = pgTable(
  "lead_activities",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    kind: text("kind").$type<ActivityKind>().notNull(),
    body: text("body").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("lead_activities_lead_idx").on(t.leadId)],
);

/** Tiptap document JSON, rendered by src/features/tin-tuc/post-body.tsx. */
export type PostBody = { type: "doc"; content?: unknown[] };

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    coverUrl: text("cover_url"),
    coverAlt: text("cover_alt").notNull().default(""),
    body: jsonb("body").$type<PostBody>().notNull().default({ type: "doc", content: [] }),
    /** <title> when set, used as-is (no site suffix). Empty = the post title + suffix. */
    seoTitle: text("seo_title").notNull().default(""),
    /** Meta description when set; otherwise the excerpt. */
    metaDescription: text("meta_description").notNull().default(""),
    /** The search phrase this post targets; drives the editor's SEO checks only. */
    focusKeyword: text("focus_keyword").notNull().default(""),
    /** Keep out of search results, the sitemap and llms.txt. */
    noindex: boolean("noindex").notNull().default(false),
    status: text("status").$type<"draft" | "published">().notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** The Sanity document this post was imported from, if any. */
    sanityId: text("sanity_id").unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("posts_published_idx").on(t.status, t.publishedAt)],
);

/**
 * Old slugs of published posts. When a slug changes, the old URL 308s to the
 * new one (src/proxy.ts) so links and rankings carry over.
 */
export const postRedirects = pgTable("post_redirects", {
  id: serial("id").primaryKey(),
  fromSlug: text("from_slug").notNull().unique(),
  postId: integer("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type LeadActivity = typeof leadActivities.$inferSelect;
export type Post = typeof posts.$inferSelect;
