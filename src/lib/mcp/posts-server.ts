import "server-only";
import { isIP } from "node:net";
import { and, desc, eq, ilike, ne, notInArray, or, type SQL } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getDb, schema } from "@/db";
import type { Post, PostBody } from "@/db/schema";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, fileStem, saveImage } from "@/lib/admin/storage";
import { postUrl, routePaths, siteUrl } from "@/lib/i18n/routes";
import type { Locale } from "@/lib/i18n/config";
import { POSTS_TAG } from "@/lib/posts/queries";
import { clearSlugCache } from "@/lib/posts/slugs";
import { pingIndexNow, recordSlugChange } from "@/lib/posts/publish";
import { analyzeSeo } from "@/features/admin/seo/analyze";
import { docImages, docToMarkdown, markdownToDoc } from "@/lib/posts/markdown";
import { slugify } from "@/features/admin/slugify";

/**
 * MCP tools for the news section (/tin-tuc, and its English translations on
 * /en/news), so an AI assistant (Claude, ChatGPT, …) can list, read, write,
 * translate and publish posts. The same rules as the /admin editor apply; see
 * src/app/admin/(panel)/posts/actions.ts.
 *
 * Bodies travel as Markdown and are stored as the editor's Tiptap JSON, so a
 * post written here opens and edits normally in /admin. Images from other
 * sites are copied to our own storage first: next/image only serves the hosts
 * listed in next.config.ts.
 */

/** "/thue-xe → /en/car-rental, …", for the translation rules. */
const ENGLISH_PATHS = Object.values(routePaths)
  .filter((p) => p.vi !== "/" && p.en)
  .map((p) => `${p.vi} → ${p.en}`)
  .concat(["/ → /en", "/thue-xe/thue-xe-7-cho → /en/car-rental/car-rental-7-seat (same pattern for 4, 16, 29, 45 seats and limousine)"])
  .join(", ");

const INSTRUCTIONS = `This server manages the news/blog posts of DVDL Đại Dương Ban Mê (dvdldaiduong.com), a chauffeured car and tour company in Buôn Ma Thuột, Đắk Lắk, Vietnam.

Writing rules:
- Posts are in Vietnamese. The title is the page's H1, so start the body with paragraphs or "##" headings, never "#".
- Supported Markdown: ## / ### / #### headings, paragraphs, **bold**, *italic*, ~~strike~~, links, bullet and numbered lists, > quotes, --- rules, and images on their own line as ![alt text](https://...). Tables and HTML are flattened to plain text, so avoid them.
- Every image needs descriptive Vietnamese alt text.
- Business facts: the company only rents cars WITH a driver (never self-drive), operates 24/7, has 4- to 45-seat vehicles. Never quote prices in a post; link to https://www.dvdldaiduong.com/bang-gia instead. Booking page: https://www.dvdldaiduong.com/dat-xe.
- Always write an excerpt (1–2 sentences, under 400 characters) and a cover image with alt text when possible.

SEO (every save returns an "seo" report with a 0–100 score and the checks that still fail):
- Set focus_keyword to the Vietnamese search phrase the post targets (e.g. "thuê xe đi Buôn Đôn"); extra phrases after commas are secondary.
- Put the keyword early in the title or seo_title (≤ 60 characters), in meta_description (120–160 characters), in the first paragraph and in at least one "##" heading.
- Link to at least two pages of the site (service pages, /bang-gia, /dat-xe, other posts) and one reputable outside source.
- After saving, read the seo report and fix what you can with update_post before handing over. Don't change the slug of a published post unless asked.

Publishing: create posts as drafts unless the user clearly asks to publish. After saving, give the user the admin link so they can review it.

English translations (/en/news/<slug>):
- Every Vietnamese post can have one English version, saved with save_translation (post_id = the Vietnamese post). list_posts with untranslated: true finds posts that still need one.
- Write natural English for foreign travellers, not a word-for-word rendering. Keep every fact, heading structure, image and link of the original; don't add claims it doesn't make.
- Place names: Vietnamese without accents, as foreigners search them (Buon Ma Thuot, Dak Lak, Lak Lake, Buon Don, Dray Nur). After the 2025 province merger, give the new province with the old one in brackets, e.g. "Gia Nghia (Lam Dong, formerly Dak Nong)". Keep dish names in Vietnamese with a short explanation.
- Point internal links at the English pages: ${ENGLISH_PATHS}. Links to another article go to its English version if it has one (see list_posts), otherwise to the Vietnamese article.
- Translate image alt text and the cover alt; reuse the original's image URLs.
- Choose an English focus_keyword (what a foreign traveller would type, e.g. "Buon Ma Thuot airport transfer"), an English slug from it, seo_title ≤ 60 characters and meta_description 120–160 characters. The seo report works the same way as for Vietnamese posts.
- Save translations as drafts unless the user asks to publish.`;

const MAX_MARKDOWN = 200_000;

// ---------------------------------------------------------------- helpers

function revalidatePublic() {
  revalidateTag(POSTS_TAG, { expire: 0 });
  clearSlugCache();
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/en/llms.txt");
  revalidatePath("/llms-full.txt");
}

/** "2026-12-09T08:30" is read as Vietnam time; anything else must be a full ISO date. */
function parseDate(value: string): Date | null {
  const v = value.trim();
  const local = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v);
  const d = new Date(local ? `${v.length === 16 ? `${v}:00` : v}+07:00` : v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Images next/image can already serve (next.config.ts remotePatterns, dev uploads). */
function isOwnImage(src: string): boolean {
  if (src.startsWith("/uploads/") || src.startsWith("/images/")) return true;
  try {
    const u = new URL(src);
    return u.protocol === "https:" && (u.hostname.endsWith(".public.blob.vercel-storage.com") || u.hostname === "cdn.sanity.io");
  } catch {
    return false;
  }
}

function isPrivateHost(hostname: string): boolean {
  const h = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal") || h.endsWith(".local")) return true;
  const v = isIP(h);
  if (v === 4) return /^(0|10|127|169\.254|172\.(1[6-9]|2\d|3[01])|192\.168|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\./.test(h);
  if (v === 6) return h === "::1" || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80") || h.startsWith("::ffff:");
  return false;
}

/** Downloads a public image and stores it like an /admin upload. Returns the new URL. */
async function rehostImage(src: string, nameHint?: string): Promise<string> {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    throw new Error(`Invalid image URL: ${src}`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error(`Image URL must be http(s): ${src}`);
  if (isPrivateHost(url.hostname)) throw new Error(`Image host not allowed: ${url.hostname}`);

  // Redirects are followed by hand so every hop is checked against private hosts.
  let res: Response | null = null;
  for (let hop = 0; hop < 4; hop++) {
    res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(20_000) });
    const location = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (!location) break;
    url = new URL(location, url);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error(`Image URL must be http(s): ${src}`);
    if (isPrivateHost(url.hostname)) throw new Error(`Image host not allowed: ${url.hostname}`);
    if (hop === 3) throw new Error(`Too many redirects: ${src}`);
  }
  if (!res) throw new Error(`Could not download image: ${src}`);
  if (!res.ok) throw new Error(`Could not download image (${res.status}): ${src}`);
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!IMAGE_TYPES[type]) throw new Error(`Not a supported image (${type || "unknown type"}): ${src}`);
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_IMAGE_BYTES) throw new Error(`Image larger than 8 MB: ${src}`);
  const data = await res.arrayBuffer();
  if (data.byteLength > MAX_IMAGE_BYTES) throw new Error(`Image larger than 8 MB: ${src}`);

  const name = nameHint || decodeURIComponent(url.pathname.split("/").pop() || "image");
  return saveImage(data, fileStem(name), type);
}

/** Copies every foreign image in the body to our storage, in place. */
async function rehostBodyImages(body: PostBody, slug: string): Promise<void> {
  const cache = new Map<string, string>();
  for (const node of docImages(body)) {
    const src = String(node.attrs?.src ?? "");
    if (!src || isOwnImage(src)) continue;
    if (!cache.has(src)) cache.set(src, await rehostImage(src, typeof node.attrs?.alt === "string" && node.attrs.alt ? node.attrs.alt : slug));
    node.attrs = { ...node.attrs, src: cache.get(src) };
  }
}

async function resolveCover(cover: string | null | undefined, hint: string): Promise<string | null | undefined> {
  if (cover === undefined || cover === null) return cover;
  const c = cover.trim();
  if (!c) return null;
  return isOwnImage(c) ? c : rehostImage(c, hint);
}

/** The /admin editor's SEO checklist, run on the saved post. */
function seoReport(p: Post) {
  const r = analyzeSeo({
    locale: p.locale,
    title: p.title,
    seoTitle: p.seoTitle,
    slug: p.slug,
    excerpt: p.excerpt,
    metaDescription: p.metaDescription,
    focusKeyword: p.focusKeyword,
    coverUrl: p.coverUrl ?? "",
    coverAlt: p.coverAlt,
    body: p.body,
    noindex: p.noindex,
    ...(p.status === "published" ? { publishedSlug: p.slug } : {}),
  });
  return {
    score: r.score,
    to_fix: r.checks.filter((c) => c.status !== "good").map((c) => ({ status: c.status, check: c.label, ...(c.detail ? { how: c.detail } : {}) })),
  };
}

function links(post: Pick<Post, "id" | "slug" | "status" | "locale">) {
  return {
    admin_url: `${siteUrl}/admin/posts/${post.id}`,
    public_url: postUrl(post.locale, post.slug),
    ...(post.status !== "published" ? { note: "Draft: the public URL works only after publishing." } : {}),
  };
}

function summary(p: Post) {
  return {
    id: p.id,
    locale: p.locale,
    ...(p.translationOf ? { translation_of: p.translationOf } : {}),
    title: p.title,
    slug: p.slug,
    status: p.status,
    excerpt: p.excerpt,
    cover_image_url: p.coverUrl,
    cover_alt: p.coverAlt,
    seo_title: p.seoTitle,
    meta_description: p.metaDescription,
    focus_keyword: p.focusKeyword,
    noindex: p.noindex,
    published_at: p.publishedAt?.toISOString() ?? null,
    updated_at: p.updatedAt.toISOString(),
    ...links(p),
  };
}

const ok = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });
const fail = (message: string) => ({ content: [{ type: "text" as const, text: message }], isError: true });

async function slugTaken(slug: string, locale: Locale, exceptId?: number): Promise<boolean> {
  const db = await getDb();
  const { posts } = schema;
  const [row] = await db
    .select({ id: posts.id })
    .from(posts)
    .where(and(eq(posts.locale, locale), eq(posts.slug, slug), exceptId ? ne(posts.id, exceptId) : undefined))
    .limit(1);
  return Boolean(row);
}

async function findPost(id?: number, slug?: string, locale: Locale = "vi"): Promise<Post | null> {
  const db = await getDb();
  const { posts } = schema;
  const where = id ? eq(posts.id, id) : slug ? and(eq(posts.locale, locale), eq(posts.slug, slug)) : null;
  if (!where) return null;
  const [row] = await db.select().from(posts).where(where).limit(1);
  return row ?? null;
}

async function findTranslation(originalId: number, locale: Locale): Promise<Post | null> {
  const db = await getDb();
  const { posts } = schema;
  const [row] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.translationOf, originalId), eq(posts.locale, locale)))
    .limit(1);
  return row ?? null;
}

// ---------------------------------------------------------------- schemas

const postFields = {
  excerpt: z.string().max(400).optional().describe("1–2 sentence summary shown in listings and search results (max 400 chars)."),
  slug: z.string().max(100).optional().describe("URL slug. Optional: derived from the title. Vietnamese accents are stripped."),
  cover_image_url: z
    .string()
    .nullable()
    .optional()
    .describe("Cover image URL (https). Images from other sites are downloaded and stored on our own storage. null removes the cover."),
  cover_alt: z.string().max(200).optional().describe("Alt text for the cover image, in the post's language."),
  status: z.enum(["draft", "published"]).optional().describe('"draft" (hidden) or "published" (live). Publish only when the user asks.'),
  published_at: z
    .string()
    .optional()
    .describe('Publish time: ISO 8601, or "YYYY-MM-DDTHH:mm" in Vietnam time. A future time schedules the post. Defaults to now when publishing.'),
  seo_title: z.string().max(120).optional().describe("The <title> shown on Google, used as-is (no site name appended). ≤ 60 characters. Empty = post title + site name."),
  meta_description: z.string().max(300).optional().describe("Description shown under the title on Google, 120–160 characters. Empty = the excerpt."),
  focus_keyword: z.string().max(200).optional().describe('Search phrase the post targets; more phrases after commas count as secondary, e.g. "thuê xe đi Buôn Đôn, xe 7 chỗ Buôn Đôn".'),
  noindex: z.boolean().optional().describe("true keeps the post out of Google and the sitemap (it stays reachable by link)."),
};

type PostFieldsInput = {
  title?: string;
  markdown?: string;
  excerpt?: string;
  slug?: string;
  cover_image_url?: string | null;
  cover_alt?: string;
  status?: "draft" | "published";
  published_at?: string;
  seo_title?: string;
  meta_description?: string;
  focus_keyword?: string;
  noindex?: boolean;
};

/** Inserts a post (an original, or a translation of `translationOf`). */
async function insertPost(locale: Locale, translationOf: number | null, input: PostFieldsInput & { title: string; markdown: string }, fallbackCover: string | null = null) {
  const title = input.title.trim();
  const slug = slugify(input.slug || title);
  if (!slug) return fail("Could not build a slug from the title; pass one explicitly.");
  if (await slugTaken(slug, locale)) return fail(`Slug "${slug}" is already used by another ${locale === "en" ? "English" : "Vietnamese"} post. Pick a different slug.`);

  let publishedAt: Date | null = null;
  if (input.published_at) {
    publishedAt = parseDate(input.published_at);
    if (!publishedAt) return fail(`Invalid published_at: ${input.published_at}`);
  }
  const status = input.status ?? "draft";
  if (status === "published" && !publishedAt) publishedAt = new Date();

  try {
    const body = markdownToDoc(input.markdown);
    if (!body.content?.length) return fail("The Markdown body is empty.");
    await rehostBodyImages(body, slug);
    const cover = await resolveCover(input.cover_image_url, `${slug}-cover`);
    const coverUrl = cover === undefined ? fallbackCover : cover;

    const db = await getDb();
    const [post] = await db
      .insert(schema.posts)
      .values({
        locale,
        translationOf,
        title,
        slug,
        excerpt: (input.excerpt ?? "").trim(),
        coverUrl,
        coverAlt: (input.cover_alt ?? "").trim(),
        body,
        status,
        publishedAt,
        seoTitle: (input.seo_title ?? "").trim(),
        metaDescription: (input.meta_description ?? "").trim(),
        focusKeyword: (input.focus_keyword ?? "").trim(),
        noindex: input.noindex ?? false,
      })
      .returning();
    await recordSlugChange(post.id, locale, null, slug);
    revalidatePublic();
    if (translationOf) revalidatePath(`/admin/posts/${translationOf}`);
    if (post.status === "published" && !post.noindex) pingIndexNow(post.locale, post.slug);
    return ok({ ...summary(post), seo: seoReport(post) });
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }
}

/** Changes the fields given and leaves the rest. */
async function updateExisting(post: Post, input: PostFieldsInput) {
  const title = input.title?.trim() ?? post.title;
  const slug = input.slug !== undefined ? slugify(input.slug || title) : post.slug;
  if (!slug) return fail("Invalid slug.");
  if (slug !== post.slug && (await slugTaken(slug, post.locale, post.id))) return fail(`Slug "${slug}" is already used by another post.`);

  const status = input.status ?? post.status;
  let publishedAt = post.publishedAt;
  if (input.published_at !== undefined) {
    publishedAt = parseDate(input.published_at);
    if (!publishedAt) return fail(`Invalid published_at: ${input.published_at}`);
  }
  if (status === "published" && !publishedAt) publishedAt = new Date();

  try {
    let body = post.body;
    if (input.markdown !== undefined) {
      body = markdownToDoc(input.markdown);
      if (!body.content?.length) return fail("The Markdown body is empty.");
      await rehostBodyImages(body, slug);
    }
    const coverUrl = await resolveCover(input.cover_image_url, `${slug}-cover`);

    const db = await getDb();
    const [updated] = await db
      .update(schema.posts)
      .set({
        title,
        slug,
        body,
        status,
        publishedAt,
        ...(input.excerpt !== undefined ? { excerpt: input.excerpt.trim() } : {}),
        ...(coverUrl !== undefined ? { coverUrl } : {}),
        ...(input.cover_alt !== undefined ? { coverAlt: input.cover_alt.trim() } : {}),
        ...(input.seo_title !== undefined ? { seoTitle: input.seo_title.trim() } : {}),
        ...(input.meta_description !== undefined ? { metaDescription: input.meta_description.trim() } : {}),
        ...(input.focus_keyword !== undefined ? { focusKeyword: input.focus_keyword.trim() } : {}),
        ...(input.noindex !== undefined ? { noindex: input.noindex } : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.posts.id, post.id))
      .returning();
    // A renamed published post keeps its old URL as a redirect, like in /admin.
    await recordSlugChange(post.id, post.locale, { slug: post.slug, status: post.status }, slug);
    revalidatePublic();
    revalidatePath(`/admin/posts/${post.id}`);
    if (updated.status === "published" && !updated.noindex) pingIndexNow(updated.locale, updated.slug);
    return ok({ ...summary(updated), seo: seoReport(updated) });
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }
}

// ---------------------------------------------------------------- server

export function createPostsServer(): McpServer {
  const server = new McpServer({ name: "dvdldaiduong-posts", version: "1.1.0" }, { instructions: INSTRUCTIONS });

  server.registerTool(
    "list_posts",
    {
      title: "List posts",
      description:
        "List news posts, newest first. Filter by language, status or search titles/slugs. Vietnamese posts include their English version (english), or null when they have none.",
      inputSchema: {
        locale: z.enum(["vi", "en", "all"]).optional().describe('"vi" (originals, default), "en" (translations) or "all".'),
        status: z.enum(["draft", "published", "all"]).optional().describe('Default "all".'),
        untranslated: z.boolean().optional().describe("true: only Vietnamese posts with no English version yet."),
        query: z.string().optional().describe("Text to look for in the title or slug."),
        limit: z.number().int().min(1).max(100).optional().describe("Default 20."),
        offset: z.number().int().min(0).optional(),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ locale = "vi", status = "all", untranslated = false, query, limit = 20, offset = 0 }) => {
      const db = await getDb();
      const { posts } = schema;
      const filters: SQL[] = [];
      if (untranslated) filters.push(eq(posts.locale, "vi"));
      else if (locale !== "all") filters.push(eq(posts.locale, locale));
      if (status !== "all") filters.push(eq(posts.status, status));
      if (query?.trim()) {
        const q = `%${query.trim()}%`;
        filters.push(or(ilike(posts.title, q), ilike(posts.slug, q))!);
      }
      const translations = await db.select().from(posts).where(eq(posts.locale, "en"));
      const english = new Map(translations.map((t) => [t.translationOf, t]));
      if (untranslated && english.size) filters.push(notInArray(posts.id, [...english.keys()].filter((id): id is number => id !== null)));
      const rows = await db
        .select()
        .from(posts)
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(posts.updatedAt))
        .limit(limit)
        .offset(offset);
      return ok(
        rows.map((p) => {
          if (p.locale !== "vi") return summary(p);
          const en = english.get(p.id);
          return { ...summary(p), english: en ? { id: en.id, slug: en.slug, status: en.status, public_url: postUrl("en", en.slug) } : null };
        }),
      );
    },
  );

  server.registerTool(
    "get_post",
    {
      title: "Get post",
      description: "Read one post with its body as Markdown. Give id, or slug (with locale for an English slug).",
      inputSchema: {
        id: z.number().int().optional(),
        slug: z.string().optional(),
        locale: z.enum(["vi", "en"]).optional().describe('Language of the slug. Default "vi".'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ id, slug, locale }) => {
      const post = await findPost(id, slug, locale);
      if (!post) return fail("Post not found.");
      const english = post.locale === "vi" ? await findTranslation(post.id, "en") : null;
      return ok({
        ...summary(post),
        ...(post.locale === "vi" ? { english: english ? { id: english.id, slug: english.slug, status: english.status } : null } : {}),
        seo: seoReport(post),
        markdown: docToMarkdown(post.body),
      });
    },
  );

  server.registerTool(
    "create_post",
    {
      title: "Create post",
      description:
        "Create a Vietnamese news post from Markdown. Saved as a draft unless status is \"published\". Returns the admin link for review and the public link. For an English version use save_translation.",
      inputSchema: {
        title: z.string().min(1).max(200).describe("Post title (Vietnamese)."),
        markdown: z.string().min(1).max(MAX_MARKDOWN).describe("Post body in Markdown. Do not repeat the title as a heading."),
        ...postFields,
      },
      annotations: { destructiveHint: false, idempotentHint: false },
    },
    async (input) => insertPost("vi", null, input),
  );

  server.registerTool(
    "update_post",
    {
      title: "Update post",
      description:
        "Change an existing post (Vietnamese or English). Only the fields you pass change. Passing markdown replaces the whole body (read it with get_post first). Set status to \"draft\" to unpublish.",
      inputSchema: {
        id: z.number().int().describe("Post id from list_posts or get_post."),
        title: z.string().min(1).max(200).optional(),
        markdown: z.string().min(1).max(MAX_MARKDOWN).optional().describe("New full body in Markdown."),
        ...postFields,
      },
      annotations: { destructiveHint: false, idempotentHint: true },
    },
    async (input) => {
      const post = await findPost(input.id);
      if (!post) return fail("Post not found.");
      return updateExisting(post, input);
    },
  );

  server.registerTool(
    "save_translation",
    {
      title: "Save translation",
      description:
        "Create or update the English version of a Vietnamese post, published at /en/news/<slug>. Creating needs title and markdown; on an existing translation only the fields you pass change. The cover image defaults to the original's. Saved as a draft unless status is \"published\".",
      inputSchema: {
        post_id: z.number().int().describe("Id of the Vietnamese original."),
        locale: z.enum(["en"]).optional().describe('Language of the translation. Only "en" for now.'),
        title: z.string().min(1).max(200).optional().describe("English title."),
        markdown: z.string().min(1).max(MAX_MARKDOWN).optional().describe("English body in Markdown. Do not repeat the title as a heading."),
        ...postFields,
      },
      annotations: { destructiveHint: false, idempotentHint: true },
    },
    async ({ post_id, locale = "en", ...input }) => {
      const original = await findPost(post_id);
      if (!original) return fail("Post not found.");
      if (original.locale !== "vi") return fail(`Post ${post_id} is itself a translation; pass the Vietnamese original (id ${original.translationOf}).`);
      const existing = await findTranslation(original.id, locale);
      if (existing) return updateExisting(existing, input);
      if (!input.title || !input.markdown) return fail("A new translation needs title and markdown.");
      return insertPost(locale, original.id, { ...input, title: input.title, markdown: input.markdown }, original.coverUrl);
    },
  );

  server.registerTool(
    "upload_image",
    {
      title: "Upload image",
      description:
        "Store an image on the site's own storage and get its URL, for use as a cover or inside Markdown. Give image_url (a public link) or base64 data. create_post/update_post already copy outside image URLs automatically, so this is mainly for images you only have as data.",
      inputSchema: {
        image_url: z.string().optional().describe("Public http(s) URL of a JPG, PNG, WebP, GIF or AVIF image."),
        base64: z.string().optional().describe("Image file contents, base64-encoded (max 8 MB decoded)."),
        mime_type: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]).optional().describe("Required with base64."),
        filename: z.string().max(120).optional().describe("Readable name, e.g. \"ho-lak-buon-ma-thuot\"."),
      },
      annotations: { destructiveHint: false },
    },
    async ({ image_url, base64, mime_type, filename }) => {
      try {
        if (image_url) return ok({ url: await rehostImage(image_url, filename) });
        if (!base64) return fail("Give image_url or base64.");
        if (!mime_type) return fail("mime_type is required with base64.");
        const data = Buffer.from(base64.replace(/^data:[^,]*,/, ""), "base64");
        if (!data.length) return fail("base64 data is empty.");
        if (data.length > MAX_IMAGE_BYTES) return fail("Image larger than 8 MB.");
        return ok({ url: await saveImage(data, fileStem(filename || "image"), mime_type) });
      } catch (error) {
        return fail(error instanceof Error ? error.message : String(error));
      }
    },
  );

  return server;
}
