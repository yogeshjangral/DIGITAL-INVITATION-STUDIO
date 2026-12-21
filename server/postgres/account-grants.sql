-- Run as the schema owner for a newly provisioned, unprivileged studio_accounts role.
GRANT USAGE ON SCHEMA studio TO studio_accounts;
GRANT SELECT ON studio.schema_version, studio.users, studio.sessions TO studio_accounts;
GRANT INSERT (id,email,name,salt,hash), UPDATE (salt,hash) ON studio.users TO studio_accounts;
GRANT INSERT, DELETE ON studio.sessions TO studio_accounts;
GRANT INSERT (id,owner,kind,target,created) ON studio.notifications TO studio_accounts;

-- Short-lived state is deliberately outside the studio backup and restore schema.
CREATE SCHEMA IF NOT EXISTS account_private;
REVOKE ALL ON SCHEMA account_private FROM PUBLIC;
CREATE UNLOGGED TABLE IF NOT EXISTS account_private.buckets (
  id text PRIMARY KEY, kind text NOT NULL, state text NOT NULL, expires bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS buckets_expiry ON account_private.buckets(kind,expires);
GRANT USAGE ON SCHEMA account_private TO studio_accounts;
GRANT SELECT, INSERT, UPDATE, DELETE ON account_private.buckets TO studio_accounts;

-- Persist accepted authenticator periods across application and database restarts.
CREATE TABLE IF NOT EXISTS account_private.factor_steps (
  owner text PRIMARY KEY REFERENCES studio.users(id) ON DELETE CASCADE,
  last_step bigint NOT NULL
);
GRANT SELECT, INSERT, UPDATE(last_step) ON account_private.factor_steps TO studio_accounts;
