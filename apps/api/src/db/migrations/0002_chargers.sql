-- PostGIS for charger locations. A no-op where it is already enabled (local Docker, CI).
CREATE EXTENSION IF NOT EXISTS postgis;--> statement-breakpoint
CREATE TYPE "public"."access_type" AS ENUM('24_7', 'restricted');--> statement-breakpoint
CREATE TYPE "public"."amenity" AS ENUM('chai', 'wifi', 'prayer_room', 'restroom');--> statement-breakpoint
CREATE TYPE "public"."charger_city" AS ENUM('Lahore', 'Islamabad', 'Rawalpindi', 'Karachi', 'Faisalabad', 'Multan', 'Peshawar', 'M-2 Corridor');--> statement-breakpoint
CREATE TYPE "public"."charger_status" AS ENUM('submitted', 'approved', 'changes_requested', 'rejected', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."connector_type" AS ENUM('type2', 'ccs2', 'gbt', 'pk3pin', 'chademo');--> statement-breakpoint
CREATE TYPE "public"."current_type" AS ENUM('AC', 'DC');--> statement-breakpoint
CREATE TYPE "public"."hardware_type" AS ENUM('wallbox', 'portable', 'dc_fast');--> statement-breakpoint
CREATE TYPE "public"."parking_type" AS ENUM('driveway', 'garage', 'street', 'shared');--> statement-breakpoint
CREATE TYPE "public"."phase_type" AS ENUM('single', 'three');--> statement-breakpoint
CREATE TYPE "public"."staff_role" AS ENUM('reviewer', 'admin');--> statement-breakpoint
CREATE TABLE "charger_blocked_dates" (
	"charger_id" uuid NOT NULL,
	"day" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "charger_blocked_dates_charger_id_day_pk" PRIMARY KEY("charger_id","day")
);
--> statement-breakpoint
CREATE TABLE "chargers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_id" uuid NOT NULL,
	"status" charger_status DEFAULT 'submitted' NOT NULL,
	"name" varchar(80) NOT NULL,
	"description" varchar(2000) NOT NULL,
	"city" charger_city NOT NULL,
	"area" varchar(80) NOT NULL,
	"street" varchar(120) NOT NULL,
	"house_no" varchar(40) NOT NULL,
	"location" geography(Point,4326) NOT NULL,
	"public_location" geography(Point,4326) NOT NULL,
	"parking_type" "parking_type" NOT NULL,
	"access_instructions" varchar(1000) DEFAULT '' NOT NULL,
	"access_type" "access_type" NOT NULL,
	"is_gated_community" boolean NOT NULL,
	"brand" varchar(60) NOT NULL,
	"model" varchar(60) NOT NULL,
	"hardware_type" "hardware_type" NOT NULL,
	"current_type" "current_type" NOT NULL,
	"connectors" "connector_type"[] NOT NULL,
	"power_kw" double precision NOT NULL,
	"phase" "phase_type" NOT NULL,
	"cable_tethered" boolean NOT NULL,
	"ocpp_smart" boolean NOT NULL,
	"is_solar" boolean NOT NULL,
	"solar_capacity_kw" double precision,
	"has_backup_power" boolean NOT NULL,
	"earthing_confirmed" boolean NOT NULL,
	"breaker_confirmed" boolean NOT NULL,
	"safety_acknowledged" boolean NOT NULL,
	"electrician_installed" boolean NOT NULL,
	"energy_per_kwh_paisa" integer NOT NULL,
	"parking_per_hour_paisa" integer NOT NULL,
	"overstay_per_hour_paisa" integer NOT NULL,
	"min_booking_minutes" integer NOT NULL,
	"schedule" jsonb NOT NULL,
	"instant_book" boolean NOT NULL,
	"buffer_minutes" integer NOT NULL,
	"paused" boolean DEFAULT false NOT NULL,
	"amenities" "amenity"[] DEFAULT '{}'::amenity[] NOT NULL,
	"house_rules" text[] DEFAULT '{}'::text[] NOT NULL,
	"review_notes" jsonb,
	"review_message" varchar(1000),
	"reviewed_by" uuid,
	"submitted_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"approved_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chargers_power" CHECK ("chargers"."power_kw" between 1 and 400),
	CONSTRAINT "chargers_connectors" CHECK (cardinality("chargers"."connectors") between 1 and 5),
	CONSTRAINT "chargers_solar" CHECK (("chargers"."is_solar" and "chargers"."solar_capacity_kw" > 0) or (not "chargers"."is_solar" and "chargers"."solar_capacity_kw" is null)),
	CONSTRAINT "chargers_prices" CHECK ("chargers"."energy_per_kwh_paisa" between 2000 and 25000 and "chargers"."parking_per_hour_paisa" between 5000 and 100000 and "chargers"."overstay_per_hour_paisa" between 0 and 50000),
	CONSTRAINT "chargers_booking_rules" CHECK ("chargers"."min_booking_minutes" between 30 and 480 and "chargers"."buffer_minutes" between 0 and 120),
	CONSTRAINT "chargers_safety" CHECK ("chargers"."earthing_confirmed" and "chargers"."breaker_confirmed" and "chargers"."safety_acknowledged")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "staff_role" "staff_role";--> statement-breakpoint
ALTER TABLE "charger_blocked_dates" ADD CONSTRAINT "charger_blocked_dates_charger_id_chargers_id_fk" FOREIGN KEY ("charger_id") REFERENCES "public"."chargers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chargers" ADD CONSTRAINT "chargers_host_id_users_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chargers" ADD CONSTRAINT "chargers_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chargers_host_idx" ON "chargers" USING btree ("host_id") WHERE "chargers"."archived_at" is null;--> statement-breakpoint
CREATE INDEX "chargers_review_queue_idx" ON "chargers" USING btree ("status","submitted_at") WHERE "chargers"."archived_at" is null;--> statement-breakpoint
CREATE INDEX "chargers_live_public_location_gix" ON "chargers" USING gist ("public_location") WHERE "chargers"."status" = 'approved' and "chargers"."archived_at" is null;