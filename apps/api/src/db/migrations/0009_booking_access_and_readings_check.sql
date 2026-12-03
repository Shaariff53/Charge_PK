ALTER TABLE "bookings" ADD COLUMN "readings_unusual" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "readings_confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "readings_confirmed_by" uuid;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "cancelled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_readings_confirmed_by_users_id_fk" FOREIGN KEY ("readings_confirmed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Sessions finished before readings were checked: their readings stand as entered.
UPDATE "bookings" SET "readings_confirmed_at" = "ended_at" WHERE "status" = 'completed' AND "readings_confirmed_at" IS NULL;
