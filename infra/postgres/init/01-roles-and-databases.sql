-- Runs once, when the dev database volume is first created. DEV ONLY.
--
-- Two roles, as in production:
--   charge_owner  owns the schema and runs migrations
--   charge_app    what the API connects as: read and write rows, nothing else
--                 (no DDL, and no UPDATE or DELETE on audit_log; see the migrations)

CREATE ROLE charge_app LOGIN PASSWORD 'charge_app_dev_only';

CREATE DATABASE charge_test OWNER charge_owner;

\connect charge_dev
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO charge_app;

\connect charge_test
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO charge_app;
