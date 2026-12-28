CREATE TABLE "contact_clicks" (
	"id" serial PRIMARY KEY NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"kind" text NOT NULL,
	"path" text NOT NULL,
	"placement" text NOT NULL,
	"visit_id" text,
	"source" text,
	"device" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contact_clicks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "contact_clicks_at_idx" ON "contact_clicks" USING btree ("at");