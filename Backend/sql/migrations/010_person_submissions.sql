-- NEW MIGRATION: Backend/sql/migrations/010_person_submissions.sql
-- Save with exactly one .sql extension.
-- Apply once to the intended development database after a protected backup.
-- Your current working development database is police_app.
-- This adds storage only: matching backend/mobile code must be installed
-- before person creation retries are protected.
-- No existing persons are changed, merged, assigned a submission, or deleted.

BEGIN;

CREATE TABLE public.person_submissions (
  submission_id UUID PRIMARY KEY,
  officer_id UUID NOT NULL REFERENCES public.officers(id),
  person_id UUID NOT NULL REFERENCES public.persons(id),
  request_payload JSONB NOT NULL,
  result_payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT person_submissions_request_object
    CHECK (jsonb_typeof(request_payload) = 'object'),
  CONSTRAINT person_submissions_result_object
    CHECK (jsonb_typeof(result_payload) = 'object')
);

CREATE INDEX person_submissions_officer_created_idx
  ON public.person_submissions (officer_id, created_at DESC, submission_id);

COMMENT ON TABLE public.person_submissions IS
  'Creation replay records. Backend must serialize by submission reference, verify originating officer and normalized request, and insert person plus submission in one transaction. Not general identity deduplication.';

COMMENT ON COLUMN public.person_submissions.request_payload IS
  'Normalized person creation fields only. Personal data: restrict access. Never store tokens, passwords, request headers, or other credentials.';

COMMENT ON COLUMN public.person_submissions.result_payload IS
  'Original successful creation response for stable replay. Contains personal data and may not reflect subsequent person edits.';

COMMIT;

-- Verification only. Expected: person_submissions.
SELECT to_regclass('public.person_submissions') AS person_submissions;

-- Important operational notes:
-- 1. The global submission primary key permits only one recorded result.
--    Same reference + different officer/details must be rejected by backend.
-- 2. Foreign keys deliberately do not cascade deletes. Do not remove these
--    replay rows casually: removing one can make a delayed retry unsafe.
-- 3. This does not discover historical duplicate people or prevent a caller
--    using a NEW reference for the same real-world person. Search first.
-- 4. Run once. On errors stop and inspect; do not add IF NOT EXISTS merely
--    to hide a partially understood existing schema.
