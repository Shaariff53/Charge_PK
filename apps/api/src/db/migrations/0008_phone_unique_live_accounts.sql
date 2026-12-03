ALTER TABLE "users" DROP CONSTRAINT "users_phone_unique";--> statement-breakpoint
CREATE UNIQUE INDEX "users_phone_live_uq" ON "users" USING btree ("phone") WHERE "users"."status" <> 'deleted';