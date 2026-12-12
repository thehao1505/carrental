CREATE TABLE "visits" (
	"id" text PRIMARY KEY NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen" timestamp with time zone DEFAULT now() NOT NULL,
	"landing" text NOT NULL,
	"path" text NOT NULL,
	"pages" integer DEFAULT 1 NOT NULL,
	"source" text NOT NULL,
	"ref_host" text,
	"campaign" text,
	"device" text NOT NULL,
	"country" text,
	"region" text,
	"city" text
);
--> statement-breakpoint
ALTER TABLE "visits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "ip" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "region" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "visit_source" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "visit_ref_host" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "visit_campaign" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "visit_landing" text;--> statement-breakpoint
CREATE INDEX "visits_last_seen_idx" ON "visits" USING btree ("last_seen");--> statement-breakpoint
CREATE INDEX "visits_started_idx" ON "visits" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "leads_ip_idx" ON "leads" USING btree ("ip");