-- Security hardening that the ORM cannot express.

-- 1. The audit log can only ever be appended to, even by a database owner running ad-hoc SQL.
CREATE OR REPLACE FUNCTION forbid_audit_log_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only (% blocked)', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END
$$;--> statement-breakpoint

CREATE TRIGGER audit_log_no_update_delete
  BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION forbid_audit_log_change();--> statement-breakpoint

CREATE TRIGGER audit_log_no_truncate
  BEFORE TRUNCATE ON audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION forbid_audit_log_change();--> statement-breakpoint

-- 2. Keep updated_at honest without relying on application code.
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$;--> statement-breakpoint

CREATE TRIGGER users_set_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

-- 3. Least privilege for the API's runtime role (created outside migrations, per environment).
--    It may read and write rows, but never change the schema, and never edit the audit log.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'charge_app') THEN
    GRANT USAGE ON SCHEMA public TO charge_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO charge_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO charge_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM charge_app;
    -- Tables created by later migrations get the same row-level privileges automatically.
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO charge_app;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      GRANT USAGE, SELECT ON SEQUENCES TO charge_app;
  ELSE
    RAISE WARNING 'role charge_app does not exist; skipping grants. Create it and re-run this migration''s grants.';
  END IF;
END
$$;
