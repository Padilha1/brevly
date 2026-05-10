ALTER TABLE "links" ADD COLUMN "owner_id" varchar(64) DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
CREATE INDEX "links_owner_id_idx" ON "links" USING btree ("owner_id");