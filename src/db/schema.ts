import {
  type AnyPgColumn,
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
import type { VisitSource } from "../lib/visits/source";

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
}).enableRLS();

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
).enableRLS();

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
    /**
     * Where the visitor came from and roughly where they are, captured when the
     * form was sent (src/lib/visits/request.ts). `ip` is for spotting spam and
     * is cleared after 90 days; the location is Vercel's guess from that IP.
     */
    ip: text("ip"),
    country: text("country"),
    region: text("region"),
    city: text("city"),
    visitSource: text("visit_source").$type<VisitSource>(),
    visitRefHost: text("visit_ref_host"),
    visitCampaign: text("visit_campaign"),
    visitLanding: text("visit_landing"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("leads_ip_idx").on(t.ip),
    index("leads_status_idx").on(t.status),
    index("leads_created_idx").on(t.createdAt),
    index("leads_customer_idx").on(t.customerId),
  ],
).enableRLS();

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
).enableRLS();

/** Tiptap document JSON, rendered by src/features/tin-tuc/post-body.tsx. */
export type PostBody = { type: "doc"; content?: unknown[] };

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    /** "vi" for an original post, "en" for its English translation. */
    locale: text("locale").$type<"vi" | "en">().notNull().default("vi"),
    /**
     * For a translation: the Vietnamese post it translates. Each post has at
     * most one translation per locale; deleting the original deletes them.
     */
    translationOf: integer("translation_of").references((): AnyPgColumn => posts.id, { onDelete: "cascade" }),
    /** Unique within a locale: /tin-tuc/<slug> and /en/news/<slug> are separate URL spaces. */
    slug: text("slug").notNull(),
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
  (t) => [
    index("posts_published_idx").on(t.status, t.publishedAt),
    uniqueIndex("posts_locale_slug_unique").on(t.locale, t.slug),
    uniqueIndex("posts_translation_unique").on(t.translationOf, t.locale),
  ],
).enableRLS();

/**
 * Old slugs of published posts. When a slug changes, the old URL 308s to the
 * new one (src/proxy.ts) so links and rankings carry over.
 */
export const postRedirects = pgTable(
  "post_redirects",
  {
    id: serial("id").primaryKey(),
    /** The locale of the old URL: /tin-tuc/<from_slug> or /en/news/<from_slug>. */
    locale: text("locale").$type<"vi" | "en">().notNull().default("vi"),
    fromSlug: text("from_slug").notNull(),
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("post_redirects_locale_slug_unique").on(t.locale, t.fromSlug)],
).enableRLS();

/**
 * One row per visit to the public site (a browser tab, until it goes quiet for
 * five minutes), kept fresh by src/features/visit-beacon.tsx every 30 seconds.
 * A visit is "on the site now" while last_seen is recent; started_at..last_seen
 * also gives how many people were on the site at any past moment. No IP here.
 */
export const visits = pgTable(
  "visits",
  {
    /** Random id made by the browser. */
    id: text("id").primaryKey(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeen: timestamp("last_seen", { withTimezone: true }).notNull().defaultNow(),
    /** First page of the visit, and the page open now (public paths). */
    landing: text("landing").notNull(),
    path: text("path").notNull(),
    pages: integer("pages").notNull().default(1),
    source: text("source").$type<VisitSource>().notNull(),
    refHost: text("ref_host"),
    campaign: text("campaign"),
    device: text("device").$type<"mobile" | "desktop">().notNull(),
    country: text("country"),
    region: text("region"),
    city: text("city"),
  },
  (t) => [index("visits_last_seen_idx").on(t.lastSeen), index("visits_started_idx").on(t.startedAt)],
  // Keeps the table out of Supabase's public REST API; the app connects as the
  // owner, which RLS doesn't restrict.
).enableRLS();

export const contactKinds = ["call", "zalo", "copy"] as const;
export type ContactKind = (typeof contactKinds)[number];

/**
 * Taps on the site's contact buttons, from src/features/visit-beacon.tsx via
 * /api/contact-click: "call" (a tel: link), "zalo" (a zalo.me link) and "copy"
 * (the copy-number button, or the visitor copying the number by hand).
 * Staff browsers aren't counted. No IP is stored.
 */
export const contactClicks = pgTable(
  "contact_clicks",
  {
    id: serial("id").primaryKey(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    kind: text("kind").$type<ContactKind>().notNull(),
    /** Public path the tap happened on. */
    path: text("path").notNull(),
    /** Which button: "floating", "header", "footer", "booking" … or "page" for one in the page body. */
    placement: text("placement").notNull(),
    /** The visits row it belongs to, when the beacon had one; not a foreign key, visits get pruned. */
    visitId: text("visit_id"),
    source: text("source").$type<VisitSource>(),
    device: text("device").$type<"mobile" | "desktop">().notNull(),
  },
  (t) => [index("contact_clicks_at_idx").on(t.at)],
).enableRLS();

export type User = typeof users.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type LeadActivity = typeof leadActivities.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Visit = typeof visits.$inferSelect;
export type ContactClick = typeof contactClicks.$inferSelect;

/**
 * What a page that isn't a news post is for, which sets how it is scored
 * (src/features/admin/seo/analyze.ts): a service page targets a search
 * phrase and needs real content; a utility page (booking, contact, about,
 * the news index) may target one; a legal page targets none.
 */
export const pageKinds = ["service", "utility", "legal"] as const;
export type PageKind = (typeof pageKinds)[number];

/**
 * SEO settings for the site's coded pages, edited in /admin/seo. Keyed by
 * public path ("/thue-xe/thue-xe-7-cho", "/en/pricing"). An empty title or
 * description means the page keeps the copy written in its code; a filled one
 * replaces it (src/lib/seo/page-seo.ts). The suggested_* columns hold drafts
 * offered in the editor, never shown on the site.
 */
export const pageSeo = pgTable("page_seo", {
  path: text("path").primaryKey(),
  kind: text("kind").$type<PageKind>().notNull().default("service"),
  focusKeyword: text("focus_keyword").notNull().default(""),
  seoTitle: text("seo_title").notNull().default(""),
  metaDescription: text("meta_description").notNull().default(""),
  suggestedTitle: text("suggested_title").notNull().default(""),
  suggestedDescription: text("suggested_description").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();
