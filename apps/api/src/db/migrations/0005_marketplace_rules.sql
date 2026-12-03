-- Marketplace rules the ORM cannot express.

-- 1. No double booking, enforced by the database itself (safe under any concurrency):
--    two live bookings of one charger never overlap, including the host's buffer after each,
--    and a driver never holds two live bookings at the same time.
CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint

ALTER TABLE bookings ADD CONSTRAINT bookings_no_overlap_per_charger
  EXCLUDE USING gist (charger_id WITH =, tstzrange(start_at, block_end_at) WITH &&)
  WHERE (status IN ('pending', 'approved', 'active'));--> statement-breakpoint

ALTER TABLE bookings ADD CONSTRAINT bookings_no_overlap_per_driver
  EXCLUDE USING gist (driver_id WITH =, tstzrange(start_at, end_at) WITH &&)
  WHERE (status IN ('pending', 'approved', 'active'));--> statement-breakpoint

-- 2. Keep updated_at honest (set_updated_at() comes from 0001).
CREATE TRIGGER vehicles_set_updated_at BEFORE UPDATE ON vehicles FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint
CREATE TRIGGER bookings_set_updated_at BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint
CREATE TRIGGER disputes_set_updated_at BEFORE UPDATE ON disputes FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint
CREATE TRIGGER payout_accounts_set_updated_at BEFORE UPDATE ON payout_accounts FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint
CREATE TRIGGER payouts_set_updated_at BEFORE UPDATE ON payouts FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

-- 3. Uploaded files never change after upload (a new version is a new file).
CREATE OR REPLACE FUNCTION forbid_file_update() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'files are immutable' USING ERRCODE = 'insufficient_privilege';
END
$$;--> statement-breakpoint

CREATE TRIGGER files_no_update BEFORE UPDATE ON files FOR EACH ROW EXECUTE FUNCTION forbid_file_update();
