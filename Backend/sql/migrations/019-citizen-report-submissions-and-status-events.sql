-- 019-citizen-report-submissions-and-status-events.sql
-- DRAFT ONLY. NOT EXECUTED. REVIEW AND EXPLICITLY APPROVE BEFORE INSTALLATION.
-- ISOLATED TEST DATABASE ONLY: police_app_rebuild_012_test.
-- Pair with the coordinated citizen-report backend/mobile bundle before use.
-- Stop backend and other database writers before installation.
-- Never rerun after success; existing names cause refusal, not replacement.
--
-- Adds two EMPTY tables, submission receipt/ownership checks, ordinary mutation
-- guards, two future-event capture triggers, and indexes. No test reports, seeds,
-- fabricated historical events, owner backfill or updates to existing reports.
-- Existing report columns, timestamp semantics and NOT VALID ownership FK remain
-- unchanged. Coordinates are already nullable: no ALTER COLUMN is needed.
-- The history index reads existing rows but does not change their contents.
--
-- Submission contract for the FOLLOWING APPLICATION BUNDLE (not implemented here):
-- 1. Generate and retain one immutable submission UUID and reviewed input envelope
--    before sending; bind it to the authenticated citizen, not just the device.
-- 2. In ONE transaction, lock/recheck the current active citizen account first,
--    compare any stored request_payload by JSONB equality, and either return the
--    original 201 response or reject reuse with different input as a conflict.
-- 3. Otherwise insert the report AND its completed submission receipt atomically.
--    There is no persisted PENDING row: absence does not prove an earlier network
--    attempt cannot still commit. Do not automatically retry or create a new UUID.
-- 4. Recovery must join the receipt to the STILL-owned report and reauthorize the
--    current active citizen. Never return a receipt merely because its UUID exists.
--    The same owner + UUID retry must reuse exactly the reviewed canonical payload.
-- 5. Require both coordinates together or both NULL; validate finite bounds and a
--    truthful written location. Never synthesize 0,0. Do not take owner from body.
-- 6. Use explicit response fields; never save tokens, account records or passwords
--    in request_payload/response_body. Do not log report contents or envelopes.
-- 7. Paginate own history/events; authorize through the current parent report.
--    Events record observed database changes, not verified facts, dispatch, arrival
--    or a complete historical timeline. Show older coverage as incomplete.
-- 8. Keep legacy timestamp WITHOUT time zone values uninterpreted; do not migrate,
--    append Z to, or infer a timezone for them. New recording times use TIMESTAMPTZ.
-- 9. SQL is not token authorization, a rate limit, or tamper-proof audit storage.
--    The existing authenticated API and database role boundary remain necessary.
--
-- Report deletion is restricted once referenced. Ordinary UPDATE/DELETE/TRUNCATE
-- of the new tracking tables is rejected, including by maintenance scripts.
-- Database owners can disable/drop guards: these are not an adversarial audit log.
-- No privileges are granted and no existing roles or security settings are changed.
-- Functions are SECURITY INVOKER. The backend role must have the reviewed table/
-- sequence access; test it before restarting normal use. Do not grant access to
-- untrusted users to work around a privilege failure.
--
-- PostgreSQL reference for the trigger behavior used here:
-- https://www.postgresql.org/docs/18/trigger-definition.html
-- https://www.postgresql.org/docs/18/plpgsql-trigger.html

BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';

DO $database_guard$
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Citizen report migration requires police_app_rebuild_012_test.';
  END IF;
  IF to_regclass('public.citizen_accounts') IS NULL
     OR to_regclass('public.citizen_reports') IS NULL THEN
    RAISE EXCEPTION 'Required citizen account/report tables are unavailable.';
  END IF;
END
$database_guard$;

LOCK TABLE public.citizen_accounts, public.citizen_reports
  IN SHARE ROW EXCLUSIVE MODE;

DO $preflight$
DECLARE
  expected RECORD;
  object_name TEXT;
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_class c
    WHERE c.oid IN ('public.citizen_accounts'::regclass,
                    'public.citizen_reports'::regclass)
      AND c.relkind <> 'r'
  ) THEN
    RAISE EXCEPTION 'Expected ordinary citizen tables. Review this schema before proceeding.';
  END IF;

  FOR expected IN
    SELECT * FROM (VALUES
      ('citizen_accounts', 'id', 'uuid', 'NO'),
      ('citizen_accounts', 'active', 'bool', 'NO'),
      ('citizen_accounts', 'email', 'text', 'NO'),
      ('citizen_accounts', 'display_name', 'text', 'NO'),
      ('citizen_accounts', 'password_hash', 'text', 'NO'),
      ('citizen_accounts', 'created_at', 'timestamptz', 'NO'),
      ('citizen_accounts', 'updated_at', 'timestamptz', 'NO'),
      ('citizen_reports', 'id', 'uuid', 'NO'),
      ('citizen_reports', 'report_number', 'text', 'NO'),
      ('citizen_reports', 'citizen_user_id', 'uuid', 'YES'),
      ('citizen_reports', 'category', 'text', 'NO'),
      ('citizen_reports', 'description', 'text', 'NO'),
      ('citizen_reports', 'latitude', 'float8', 'YES'),
      ('citizen_reports', 'longitude', 'float8', 'YES'),
      ('citizen_reports', 'location_text', 'text', 'YES'),
      ('citizen_reports', 'status', 'text', 'NO'),
      ('citizen_reports', 'created_at', 'timestamp', 'NO'),
      ('citizen_reports', 'updated_at', 'timestamp', 'NO')
    ) AS required(table_name, column_name, udt_name, is_nullable)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema = 'public'
        AND c.table_name = expected.table_name
        AND c.column_name = expected.column_name
        AND c.udt_name = expected.udt_name
        AND c.is_nullable = expected.is_nullable
    ) THEN
      RAISE EXCEPTION 'Citizen schema differs from reviewed metadata: %.%.',
        expected.table_name, expected.column_name;
    END IF;
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.citizen_accounts'::regclass AND contype = 'p'
      AND pg_get_constraintdef(oid) = 'PRIMARY KEY (id)'
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.citizen_reports'::regclass AND contype = 'p'
      AND pg_get_constraintdef(oid) = 'PRIMARY KEY (id)'
  ) THEN
    RAISE EXCEPTION 'Expected citizen account/report primary keys are unavailable.';
  END IF;

  FOREACH object_name IN ARRAY ARRAY[
    'citizen_report_submissions',
    'citizen_report_submissions_pkey',
    'citizen_report_submissions_report_id_key',
    'citizen_report_status_events',
    'citizen_report_status_events_pkey',
    'citizen_report_status_events_event_id_seq',
    'citizen_report_owner_history_idx',
    'citizen_report_status_events_report_idx'
  ] LOOP
    IF to_regclass('public.' || object_name) IS NOT NULL THEN
      RAISE EXCEPTION 'Migration object % already exists. Inspect; do not rerun.', object_name;
    END IF;
  END LOOP;

  IF to_regprocedure('public.guard_citizen_report_submission_insert()') IS NOT NULL
     OR to_regprocedure('public.capture_citizen_report_status_event()') IS NOT NULL
     OR to_regprocedure('public.reject_citizen_report_tracking_mutation()') IS NOT NULL
     OR EXISTS (
       SELECT 1 FROM pg_trigger
       WHERE tgrelid = 'public.citizen_reports'::regclass AND NOT tgisinternal
         AND tgname IN ('citizen_report_capture_insert', 'citizen_report_capture_status')
     ) THEN
    RAISE EXCEPTION 'Citizen report migration functions/triggers already exist. Inspect; do not overwrite.';
  END IF;
END
$preflight$;

CREATE TABLE public.citizen_report_submissions (
  citizen_id UUID NOT NULL
    REFERENCES public.citizen_accounts(id) ON DELETE RESTRICT,
  submission_id UUID NOT NULL,
  request_payload JSONB NOT NULL
    CHECK (jsonb_typeof(request_payload) = 'object'),
  report_id UUID NOT NULL UNIQUE
    REFERENCES public.citizen_reports(id) ON DELETE RESTRICT,
  response_status INTEGER NOT NULL DEFAULT 201 CHECK (response_status = 201),
  response_body JSONB NOT NULL
    CHECK (jsonb_typeof(response_body) = 'object'),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (citizen_id, submission_id)
);

CREATE TABLE public.citizen_report_status_events (
  event_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  report_id UUID NOT NULL
    REFERENCES public.citizen_reports(id) ON DELETE RESTRICT,
  event_kind TEXT NOT NULL
    CHECK (event_kind IN ('SUBMISSION_RECORDED', 'STATUS_CHANGED')),
  previous_status TEXT,
  recorded_status TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT citizen_report_event_shape CHECK (
    (event_kind = 'SUBMISSION_RECORDED' AND previous_status IS NULL)
    OR
    (event_kind = 'STATUS_CHANGED' AND previous_status IS NOT NULL
      AND previous_status IS DISTINCT FROM recorded_status)
  )
);

CREATE INDEX citizen_report_owner_history_idx
  ON public.citizen_reports(citizen_user_id, created_at DESC, id DESC)
  WHERE citizen_user_id IS NOT NULL;
CREATE INDEX citizen_report_status_events_report_idx
  ON public.citizen_report_status_events(report_id, event_id DESC);

CREATE FUNCTION public.guard_citizen_report_submission_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  current_report_number TEXT;
BEGIN
  -- Same lock order as the future application transaction: citizen, then report.
  -- FOR SHARE prevents a concurrent active/owner change during this insert.
  PERFORM 1 FROM public.citizen_accounts
    WHERE id = NEW.citizen_id AND active = TRUE
    FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'An active citizen account is required for a report receipt.';
  END IF;

  SELECT report_number INTO current_report_number
    FROM public.citizen_reports
    WHERE id = NEW.report_id AND citizen_user_id = NEW.citizen_id
    FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Report receipt owner does not match its report.';
  END IF;

  IF (NEW.response_body ->> 'id') IS DISTINCT FROM NEW.report_id::TEXT
     OR (NEW.response_body ->> 'report_number') IS DISTINCT FROM current_report_number THEN
    RAISE EXCEPTION 'Report receipt does not identify its recorded report.';
  END IF;
  NEW.recorded_at := clock_timestamp();
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.capture_citizen_report_status_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.citizen_report_status_events
      (report_id, event_kind, previous_status, recorded_status)
    VALUES (NEW.id, 'SUBMISSION_RECORDED', NULL, NEW.status);
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.citizen_report_status_events
      (report_id, event_kind, previous_status, recorded_status)
    VALUES (NEW.id, 'STATUS_CHANGED', OLD.status, NEW.status);
  END IF;
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.reject_citizen_report_tracking_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  RAISE EXCEPTION 'Citizen report receipts and recorded status events cannot be updated, deleted or truncated through ordinary writes.';
END
$function$;

CREATE TRIGGER citizen_report_submission_insert_guard
  BEFORE INSERT ON public.citizen_report_submissions
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_report_submission_insert();

CREATE TRIGGER citizen_report_submissions_no_mutation
  BEFORE UPDATE OR DELETE ON public.citizen_report_submissions
  FOR EACH ROW EXECUTE FUNCTION public.reject_citizen_report_tracking_mutation();
CREATE TRIGGER citizen_report_submissions_no_truncate
  BEFORE TRUNCATE ON public.citizen_report_submissions
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citizen_report_tracking_mutation();
CREATE TRIGGER citizen_report_events_no_mutation
  BEFORE UPDATE OR DELETE ON public.citizen_report_status_events
  FOR EACH ROW EXECUTE FUNCTION public.reject_citizen_report_tracking_mutation();
CREATE TRIGGER citizen_report_events_no_truncate
  BEFORE TRUNCATE ON public.citizen_report_status_events
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citizen_report_tracking_mutation();

CREATE TRIGGER citizen_report_capture_insert
  AFTER INSERT ON public.citizen_reports
  FOR EACH ROW EXECUTE FUNCTION public.capture_citizen_report_status_event();
CREATE TRIGGER citizen_report_capture_status
  AFTER UPDATE ON public.citizen_reports
  FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.capture_citizen_report_status_event();

COMMENT ON TABLE public.citizen_report_submissions IS
  'Completed owner-scoped report submission receipts. No pending rows, automatic retry permission or authorization by UUID alone. Future API must compare canonical payloads, serialize by current active citizen account, save report plus receipt in one transaction, and reauthorize against current report ownership on recovery. Ordinary mutation guards are not protection against a database owner.';
COMMENT ON COLUMN public.citizen_report_submissions.request_payload IS
  'Server-validated canonical reviewed request, excluding submission ID and authentication data. JSONB equality is the replay comparison; same reference with different input must be rejected. Contains private report text; never log or expose across accounts.';
COMMENT ON COLUMN public.citizen_report_submissions.response_body IS
  'Original successful explicitly selected report response, not the current report status. API must return this snapshot only after reauthorization, and use a separate current detail read for latest status. Contains private report text.';
COMMENT ON TABLE public.citizen_report_status_events IS
  'Only future database-observed inserts and actual status changes from enabled triggers. No historical backfill, actor attribution, status-transition authorization, factual verification or full-history guarantee. Authorize every read through current report ownership. No direct API INSERT to fabricate events.';
COMMENT ON COLUMN public.citizen_report_status_events.recorded_at IS
  'Server observation time for this event, not legacy created_at/updated_at, incident occurrence, dispatch acceptance, arrival or commit time. Never infer missing older events from it.';
COMMENT ON COLUMN public.citizen_report_status_events.event_id IS
  'Stable pagination identifier; transmit as a decimal string, not a potentially lossy JavaScript number. Gaps are normal. This sequence is not a timestamp or global transaction commit ordering guarantee.';

DO $empty_install_guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.citizen_report_submissions)
     OR EXISTS (SELECT 1 FROM public.citizen_report_status_events) THEN
    RAISE EXCEPTION 'New report tracking tables must be empty at installation.';
  END IF;
END
$empty_install_guard$;

COMMIT;

-- After APPROVED installation, return only metadata/counts. No citizen contents.
-- Expected on a stopped-writer successful first install: row counts 0 and 0,
-- validated new foreign keys 3, enabled report capture triggers 2.
SELECT
  current_database() AS database_name,
  to_regclass('public.citizen_report_submissions') IS NOT NULL AS submissions_created,
  to_regclass('public.citizen_report_status_events') IS NOT NULL AS events_created,
  (SELECT count(*) FROM public.citizen_report_submissions) AS initial_submission_rows,
  (SELECT count(*) FROM public.citizen_report_status_events) AS initial_event_rows,
  (SELECT count(*) FROM pg_constraint
    WHERE conrelid IN ('public.citizen_report_submissions'::regclass,
                       'public.citizen_report_status_events'::regclass)
      AND contype = 'f' AND convalidated) AS validated_new_foreign_keys,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid = 'public.citizen_reports'::regclass
      AND tgname IN ('citizen_report_capture_insert', 'citizen_report_capture_status')
      AND NOT tgisinternal AND tgenabled = 'O') AS enabled_report_capture_triggers;
