ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "deleted_at" timestamp with time zone;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "customers_deleted_at_idx" ON "customers" USING btree ("deleted_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "blacklisted_identifiers" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier_type" text NOT NULL,
	"identifier_hash" text NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blacklisted_identifiers_identifier_hash_unique" UNIQUE("identifier_hash")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "blacklisted_identifiers_type_created_idx" ON "blacklisted_identifiers" USING btree ("identifier_type","created_at" DESC NULLS LAST);
