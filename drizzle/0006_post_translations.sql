ALTER TABLE "post_redirects" DROP CONSTRAINT "post_redirects_from_slug_unique";--> statement-breakpoint
ALTER TABLE "posts" DROP CONSTRAINT "posts_slug_unique";--> statement-breakpoint
ALTER TABLE "post_redirects" ADD COLUMN "locale" text DEFAULT 'vi' NOT NULL;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "locale" text DEFAULT 'vi' NOT NULL;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "translation_of" integer;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_translation_of_posts_id_fk" FOREIGN KEY ("translation_of") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "post_redirects_locale_slug_unique" ON "post_redirects" USING btree ("locale","from_slug");--> statement-breakpoint
CREATE UNIQUE INDEX "posts_locale_slug_unique" ON "posts" USING btree ("locale","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "posts_translation_unique" ON "posts" USING btree ("translation_of","locale");--> statement-breakpoint
-- /en/news now lists English articles: drop the "articles are in Vietnamese" line from its stored description.
UPDATE "page_seo" SET
	"suggested_description" = replace("suggested_description", ' Articles are in Vietnamese.', ''),
	"meta_description" = replace("meta_description", ' Articles are in Vietnamese.', '')
WHERE "path" = '/en/news';
