-- Rules for charger listings that the ORM cannot express.

-- 1. Keep updated_at honest (set_updated_at() comes from 0001).
CREATE TRIGGER chargers_set_updated_at
  BEFORE UPDATE ON chargers
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

-- 2. A listing never changes owner, and its public point always stays a short, fixed
--    distance from the real one: never on the house, never misleadingly far away.
CREATE OR REPLACE FUNCTION check_charger_row() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  offset_m double precision;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.host_id IS DISTINCT FROM OLD.host_id THEN
    RAISE EXCEPTION 'a charger cannot change owner' USING ERRCODE = 'check_violation';
  END IF;
  offset_m := ST_Distance(NEW.location, NEW.public_location);
  IF offset_m < 100 OR offset_m > 500 THEN
    RAISE EXCEPTION 'public_location must be 100 to 500 m from location (got % m)', round(offset_m)
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint

CREATE TRIGGER chargers_check_row
  BEFORE INSERT OR UPDATE ON chargers
  FOR EACH ROW EXECUTE FUNCTION check_charger_row();
