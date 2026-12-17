-- NEW FILE: Backend/sql/migrations/011_staff_profile_version_and_history.sql
-- Save with exactly one .sql extension, using the underscore filename above.
-- Run once in the intended development database after a protected backup.
-- Current working database: police_app. Inspect current_database() BEFORE
-- running this migration. Do not rerun prior migrations.
-- This adds storage only; admin staff endpoints/UI must be installed next.
-- Existing names, badge numbers, ranks, divisions, roles, police IDs, and
-- password hashes are NOT modified. No shift or incident tables change.

BEGIN;

ALTER TABLE public.officers
  ADD COLUMN profile_version INTEGER NOT NULL DEFAULT 1;

ALTER TABLE public.officers
  ADD CONSTRAINT officers_profile_version_positive
  CHECK (profile_version > 0);

CREATE TABLE public.officer_profile_history (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  officer_id UUID NOT NULL REFERENCES public.officers(id),
  edited_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  change_reason TEXT NOT NULL,
  previous_version INTEGER NOT NULL,
  new_version INTEGER NOT NULL,
  before_data JSONB NOT NULL,
  after_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT officer_profile_history_reason_length
    CHECK (char_length(btrim(change_reason)) BETWEEN 5 AND 2000),
  CONSTRAINT officer_profile_history_version_step
    CHECK (previous_version > 0 AND new_version = previous_version + 1),
  CONSTRAINT officer_profile_history_data_objects
    CHECK (jsonb_typeof(before_data) = 'object'
       AND jsonb_typeof(after_data) = 'object'),
  CONSTRAINT officer_profile_history_unique_version
    UNIQUE (officer_id, new_version)
);

CREATE INDEX officer_profile_history_officer_created_idx
  ON public.officer_profile_history (officer_id, created_at, id);

COMMENT ON COLUMN public.officers.profile_version IS
  'Optimistic version for the new staff profile editor. Matching endpoints must lock/recheck and increment it transactionally. Not a version for all authentication or shift operations.';

COMMENT ON TABLE public.officer_profile_history IS
  'Profile changes from the matching staff editor. Store only changed names/badge/rank/division fields, reason and actor. Never passwords, hashes, tokens or credentials. Not a tamper-proof archive or an automatic audit of direct SQL/other writers.';

COMMIT;

-- Verification only: history table should be non-null; version column
-- should show integer, is_nullable NO, column_default 1.
SELECT current_database();
SELECT to_regclass('public.officer_profile_history') AS officer_profile_history;

SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'officers'
  AND column_name = 'profile_version';

-- Application policy for the upcoming endpoints:
-- * Listing/editing/history are ADMIN-only; responses explicitly whitelist
--   profile fields and never select/return password_hash.
-- * First editor changes first/last name, badge number, rank and division.
--   Police ID, role, passwords and login behavior remain outside its scope.
-- * Edits require reviewed profile version and an actual reason; profile
--   changes and history insert must commit together.
-- * Stale version -> 409; clients must refresh/review, not silently retry.
-- * No history deletion/edit endpoints and no hard staff deletion.
-- * This migration does not enforce those policies by itself.
