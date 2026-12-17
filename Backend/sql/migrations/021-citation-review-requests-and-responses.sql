-- 021-citation-review-requests-and-responses.sql
-- DRAFT ONLY. NOT EXECUTED. EXPLICIT APPROVAL REQUIRED.
-- Isolated database only: police_app_rebuild_012_test.
-- Pair with the coordinated backend/mobile review bundle BEFORE runtime tests.
-- Stop backend/other writers before approved installation. Execute once only.
-- This is an informational prototype workflow, NOT an official legal appeal.
--
-- Proposed scope requiring approval:
-- * ONE immutable review request per citizen/citation, including after a response.
--   No reopening, edits, replacement requests, attachments or automatic retries.
-- * An active citizen account AND current active citation grant are required to
--   create and to read/recover that citizen's request or its responses.
-- * Paid and unpaid citations may have informational requests; nothing here
--   changes money, deadlines, collection, legal rights or a payment receipt.
-- * SUBMITTED -> IN_REVIEW -> RESPONDED. No skipped/reversed transitions.
--   RESPONDED means a prototype written response was recorded, NOT cancellation,
--   acceptance of an appeal, a refund, a fine adjustment or an official decision.
-- * A current ADMIN may read the private queue and record the two transitions.
--   Every such API operation must recheck officers.role from the database; there
--   is no invented officers.active column or authorization by a client role.
-- * An admin may record a response to an existing request even if its citizen's
--   grant/account was later deactivated. This NEVER restores citizen access.
--   The citizen must still have an active account and current active grant to
--   see anything. No automatic notification/email/SMS is sent by this migration.
-- * Response text is citizen-visible; no internal notes/attachments in this MVP.
-- * No backfill, example requests/responses, new grants or fixture changes.
--
-- The two NEW tables are append-only through ordinary writes. The event stream
-- is the versioned state: version 1 SUBMITTED, 2 IN_REVIEW, 3 RESPONDED. Parent row
-- locks serialize appends; expected_version and per-request command UUIDs support
-- conflict/recovery handling. This is NOT proof against a database owner, who can
-- disable triggers or change schema. No RLS, auth-token checking or role grants
-- are introduced; trusted authenticated API/database-role boundaries still apply.
--
-- APPLICATION CONTRACT (must be implemented in the following source bundle):
-- A. Use explicit READ COMMITTED transactions with bounded lock/query timeouts.
--    Current citizen locks: account FOR SHARE -> grant FOR SHARE -> citation FOR
--    SHARE -> request (if any). Current admin locks: own officer FOR SHARE ->
--    request FOR UPDATE for transitions. Never trust actor IDs from request body.
-- B. Validate/trim reason 10..5000 and response 5..5000 characters. All request
--    bodies strict; server-generated request ID. Retain the reviewed submission
--    UUID+canonical reason+citation ID BEFORE dispatch, bound to the current user.
-- C. Same citizen+submission UUID with exactly the original citation/reason returns
--    its original submission receipt from request+version-1 event. Changed input
--    is a conflict; never repurpose the UUID. A new UUID for a citation already
--    requested is a conflict; offer its owned existing request after authorization.
-- D. Admin retains reviewed command UUID+expected version+target status+response.
--    On replay, authenticate current ADMIN first, then compare command's stored
--    officer, expected_version, target and exact response. Return the ORIGINAL
--    event receipt only for an exact match, even if a later event now exists.
--    Changed inputs/actor are a conflict, not a new action. Do not auto-retry.
-- E. Recovery must reauthorize every time. Unknown outcome is not proof a write
--    failed. Retain original reference/envelope; no automatic resubmission or
--    new-reference fallback. This migration does not provide HTTP recovery routes.
-- F. Citizen reads/recovery join BOTH request.citizen_id=current caller AND its
--    citation's current active citizen_citation_access grant, plus active account.
--    Possession of citation number, request ID or submission UUID is NOT access.
--    Admin reads/recovery recheck current ADMIN from DB, not only an old JWT.
-- G. Paginate the queue/history with deterministic tie-breakers. Never expose
--    officer profiles, passwords, grant approval notes or another citizen's rows.
--    Do not log review reasons, responses, tokens or full request envelopes.
-- H. Original 201 submission receipt stays SUBMITTED/version 1; current request
--    status comes from a separate detail read of its latest event. These are
--    intentionally different after admin progress. Do not overwrite saved receipts.
-- I. New times are TIMESTAMPTZ server recording times, NOT legacy citation times.
--    Do not append Z to or reinterpret existing timestamp-without-zone values.
-- J. Never UPDATE citations, grants, payments or their receipts as a side effect.
--    No administrative resolution action may silently change those records.
--    UI must explain that this prototype request does not pause payments/deadlines
--    or implement an official appeal/cancellation/refund process.
-- K. All functions are SECURITY INVOKER. Check reviewed backend-role privileges
--    before restart; do not grant untrusted roles broad table access to fix errors.
--    Ordinary deletion/truncation of new tracking rows is intentionally rejected.
--
-- PostgreSQL 18 references:
-- https://www.postgresql.org/docs/18/explicit-locking.html
-- https://www.postgresql.org/docs/18/plpgsql-trigger.html

BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';

DO $database_guard$
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Migration 021 requires police_app_rebuild_012_test.';
  END IF;
  IF to_regclass('public.citizen_accounts') IS NULL
     OR to_regclass('public.citizen_citation_access') IS NULL
     OR to_regclass('public.citations') IS NULL
     OR to_regclass('public.officers') IS NULL THEN
    RAISE EXCEPTION 'Required citizen/citation/access/officer schema is unavailable.';
  END IF;
END
$database_guard$;

LOCK TABLE public.citizen_accounts, public.citizen_citation_access,
  public.citations, public.officers IN SHARE ROW EXCLUSIVE MODE;

DO $schema_guard$
DECLARE
  expected RECORD;
  object_name TEXT;
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_class
    WHERE oid IN ('public.citizen_accounts'::regclass,
                  'public.citizen_citation_access'::regclass,
                  'public.citations'::regclass, 'public.officers'::regclass)
      AND relkind <> 'r'
  ) THEN
    RAISE EXCEPTION 'Expected ordinary prerequisite tables; review schema before installation.';
  END IF;

  FOR expected IN
    SELECT * FROM (VALUES
      ('citizen_accounts', 'id', 'uuid', 'NO'),
      ('citizen_accounts', 'active', 'bool', 'NO'),
      ('citizen_citation_access', 'citizen_id', 'uuid', 'NO'),
      ('citizen_citation_access', 'citation_id', 'uuid', 'NO'),
      ('citizen_citation_access', 'active', 'bool', 'NO'),
      ('citations', 'id', 'uuid', 'NO'),
      ('citations', 'citation_number', 'text', 'NO'),
      ('citations', 'status', 'text', 'NO'),
      ('citations', 'amount_assessed', 'numeric', 'NO'),
      ('citations', 'amount_outstanding', 'numeric', 'NO'),
      ('citations', 'currency', 'text', 'NO'),
      ('citations', 'created_at', 'timestamp', 'NO'),
      ('citations', 'updated_at', 'timestamp', 'NO'),
      ('officers', 'id', 'uuid', 'NO'),
      ('officers', 'role', 'text', 'NO'),
      ('officers', 'profile_version', 'int4', 'NO')
    ) AS required(table_name, column_name, udt_name, is_nullable)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema = 'public' AND c.table_name = expected.table_name
        AND c.column_name = expected.column_name AND c.udt_name = expected.udt_name
        AND c.is_nullable = expected.is_nullable
    ) THEN
      RAISE EXCEPTION 'Schema differs from reviewed metadata: %.%.',
        expected.table_name, expected.column_name;
    END IF;
  END LOOP;

  FOREACH object_name IN ARRAY ARRAY['citizen_accounts', 'citations', 'officers']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conrelid = to_regclass('public.' || object_name) AND contype = 'p'
        AND pg_get_constraintdef(oid) = 'PRIMARY KEY (id)'
    ) THEN
      RAISE EXCEPTION 'Expected id primary key is unavailable on %.', object_name;
    END IF;
  END LOOP;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.citizen_citation_access'::regclass AND contype = 'p'
      AND pg_get_constraintdef(oid) = 'PRIMARY KEY (citizen_id, citation_id)'
  ) THEN
    RAISE EXCEPTION 'Expected citizen citation grant key is unavailable.';
  END IF;

  FOREACH object_name IN ARRAY ARRAY[
    'citation_review_requests', 'citation_review_requests_pkey',
    'citation_review_requests_owner_submission_key',
    'citation_review_requests_owner_citation_key',
    'citation_review_requests_owner_history_idx',
    'citation_review_requests_admin_queue_idx',
    'citation_review_events', 'citation_review_events_pkey',
    'citation_review_events_command_key'
  ] LOOP
    IF to_regclass('public.' || object_name) IS NOT NULL THEN
      RAISE EXCEPTION 'Migration object % already exists. Inspect; do not rerun.', object_name;
    END IF;
  END LOOP;
  IF to_regprocedure('public.guard_citation_review_request_insert()') IS NOT NULL
     OR to_regprocedure('public.seed_citation_review_submission_event()') IS NOT NULL
     OR to_regprocedure('public.guard_citation_review_event_insert()') IS NOT NULL
     OR to_regprocedure('public.reject_citation_review_mutation()') IS NOT NULL THEN
    RAISE EXCEPTION 'Migration 021 functions already exist. Inspect; do not replace.';
  END IF;
END
$schema_guard$;

CREATE TABLE public.citation_review_requests (
  id UUID PRIMARY KEY,
  citizen_id UUID NOT NULL REFERENCES public.citizen_accounts(id) ON DELETE RESTRICT,
  citation_id UUID NOT NULL REFERENCES public.citations(id) ON DELETE RESTRICT,
  submission_id UUID NOT NULL,
  reason TEXT NOT NULL
    CHECK (reason = btrim(reason) AND char_length(reason) BETWEEN 10 AND 5000),
  citation_number_snapshot TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT citation_review_requests_owner_submission_key
    UNIQUE (citizen_id, submission_id),
  CONSTRAINT citation_review_requests_owner_citation_key
    UNIQUE (citizen_id, citation_id)
);

CREATE TABLE public.citation_review_events (
  review_id UUID NOT NULL
    REFERENCES public.citation_review_requests(id) ON DELETE RESTRICT,
  version INTEGER NOT NULL CHECK (version BETWEEN 1 AND 3),
  expected_version INTEGER NOT NULL CHECK (expected_version = version - 1),
  previous_status TEXT,
  status TEXT NOT NULL CHECK (status IN ('SUBMITTED', 'IN_REVIEW', 'RESPONDED')),
  command_id UUID,
  officer_id UUID REFERENCES public.officers(id) ON DELETE RESTRICT,
  public_response TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (review_id, version),
  CONSTRAINT citation_review_events_command_key UNIQUE (review_id, command_id),
  CONSTRAINT citation_review_event_shape CHECK (
    (version = 1 AND previous_status IS NULL AND status = 'SUBMITTED'
      AND command_id IS NULL AND officer_id IS NULL AND public_response IS NULL)
    OR
    (version = 2 AND previous_status IS NOT NULL AND previous_status = 'SUBMITTED'
      AND status = 'IN_REVIEW' AND command_id IS NOT NULL
      AND officer_id IS NOT NULL AND public_response IS NULL)
    OR
    (version = 3 AND previous_status IS NOT NULL AND previous_status = 'IN_REVIEW'
      AND status = 'RESPONDED' AND command_id IS NOT NULL AND officer_id IS NOT NULL
      AND public_response IS NOT NULL AND public_response = btrim(public_response)
      AND char_length(public_response) BETWEEN 5 AND 5000)
  )
);

CREATE INDEX citation_review_requests_owner_history_idx
  ON public.citation_review_requests(citizen_id, submitted_at DESC, id DESC);
CREATE INDEX citation_review_requests_admin_queue_idx
  ON public.citation_review_requests(submitted_at DESC, id DESC);

CREATE FUNCTION public.guard_citation_review_request_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF current_setting('transaction_isolation') <> 'read committed' THEN
    RAISE EXCEPTION 'Citation review creation requires READ COMMITTED.';
  END IF;
  PERFORM 1 FROM public.citizen_accounts
    WHERE id = NEW.citizen_id AND active = TRUE FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'An active citizen account is required for a review request.';
  END IF;
  PERFORM 1 FROM public.citizen_citation_access
    WHERE citizen_id = NEW.citizen_id AND citation_id = NEW.citation_id
      AND active = TRUE FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Current active citation access is required for a review request.';
  END IF;
  SELECT citation_number INTO NEW.citation_number_snapshot FROM public.citations
    WHERE id = NEW.citation_id FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The authorized citation is unavailable.';
  END IF;
  NEW.submitted_at := clock_timestamp();
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.guard_citation_review_event_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  latest_version INTEGER;
  latest_status TEXT;
BEGIN
  IF current_setting('transaction_isolation') <> 'read committed' THEN
    RAISE EXCEPTION 'Citation review transitions require READ COMMITTED.';
  END IF;
  -- Lock a supplied administrator first, before the immutable request parent.
  -- This serializes a concurrent role change through this transaction's end.
  IF NEW.officer_id IS NOT NULL THEN
    PERFORM 1 FROM public.officers
      WHERE id = NEW.officer_id AND role = 'ADMIN' FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'A current ADMIN officer is required for a review response.';
    END IF;
  END IF;
  PERFORM 1 FROM public.citation_review_requests
    WHERE id = NEW.review_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Review request is unavailable.';
  END IF;

  SELECT version, status INTO latest_version, latest_status
    FROM public.citation_review_events
    WHERE review_id = NEW.review_id ORDER BY version DESC LIMIT 1;
  IF NOT FOUND THEN
    IF NEW.version IS DISTINCT FROM 1 OR NEW.expected_version IS DISTINCT FROM 0
       OR NEW.previous_status IS NOT NULL OR NEW.status IS DISTINCT FROM 'SUBMITTED'
       OR NEW.command_id IS NOT NULL OR NEW.officer_id IS NOT NULL
       OR NEW.public_response IS NOT NULL THEN
      RAISE EXCEPTION 'The first review event must be its original submission.';
    END IF;
  ELSE
    IF NEW.command_id IS NULL OR NEW.officer_id IS NULL THEN
      RAISE EXCEPTION 'An administrative review event requires an actor and command reference.';
    END IF;
    IF NEW.expected_version IS DISTINCT FROM latest_version
       OR NEW.version IS DISTINCT FROM latest_version + 1
       OR NEW.previous_status IS DISTINCT FROM latest_status THEN
      RAISE EXCEPTION 'Review version conflict. Read current state; do not retry automatically.';
    END IF;
    IF NOT ((latest_status = 'SUBMITTED' AND NEW.status = 'IN_REVIEW'
               AND NEW.public_response IS NULL)
         OR (latest_status = 'IN_REVIEW' AND NEW.status = 'RESPONDED'
               AND NEW.public_response IS NOT NULL)) THEN
      RAISE EXCEPTION 'Review transition is not allowed.';
    END IF;
  END IF;
  NEW.recorded_at := clock_timestamp();
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.seed_citation_review_submission_event()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  INSERT INTO public.citation_review_events
    (review_id, version, expected_version, previous_status, status,
     command_id, officer_id, public_response)
  VALUES (NEW.id, 1, 0, NULL, 'SUBMITTED', NULL, NULL, NULL);
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.reject_citation_review_mutation()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  RAISE EXCEPTION 'Citation review requests/events cannot be updated, deleted or truncated through ordinary writes.';
END
$function$;

CREATE TRIGGER cit_review_request_guard
  BEFORE INSERT ON public.citation_review_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_citation_review_request_insert();
CREATE TRIGGER cit_review_request_seed
  AFTER INSERT ON public.citation_review_requests
  FOR EACH ROW EXECUTE FUNCTION public.seed_citation_review_submission_event();
CREATE TRIGGER cit_review_requests_no_mutation
  BEFORE UPDATE OR DELETE ON public.citation_review_requests
  FOR EACH ROW EXECUTE FUNCTION public.reject_citation_review_mutation();
CREATE TRIGGER cit_review_requests_no_truncate
  BEFORE TRUNCATE ON public.citation_review_requests
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citation_review_mutation();
CREATE TRIGGER cit_review_event_guard
  BEFORE INSERT ON public.citation_review_events
  FOR EACH ROW EXECUTE FUNCTION public.guard_citation_review_event_insert();
CREATE TRIGGER cit_review_events_no_mutation
  BEFORE UPDATE OR DELETE ON public.citation_review_events
  FOR EACH ROW EXECUTE FUNCTION public.reject_citation_review_mutation();
CREATE TRIGGER cit_review_events_no_truncate
  BEFORE TRUNCATE ON public.citation_review_events
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citation_review_mutation();

COMMENT ON TABLE public.citation_review_requests IS
  'Informational prototype: one immutable request per citizen/citation, not an official appeal. Creation requires current active citizen and active grant. EVERY API read/recovery must recheck both; the snapshot/reference is not authorization. No cancellation, payment hold, fee change, refund, grant restoration or notification. Ordinary mutation guards do not protect against a database owner.';
COMMENT ON COLUMN public.citation_review_requests.citation_number_snapshot IS
  'Server-captured display label only, not a grant/ownership check or current citation status. Never authorize using this label.';
COMMENT ON COLUMN public.citation_review_requests.submission_id IS
  'Owner-bound original client submission reference. Exact canonical reason+citation replay may recover original version-1 receipt only after reauthorization; changed input is a conflict. New reference cannot bypass the one-request-per-citizen/citation rule.';
COMMENT ON TABLE public.citation_review_events IS
  'Immutable versioned progress: 1 SUBMITTED, 2 IN_REVIEW, 3 RESPONDED. New appends lock the request and check expected version and current ADMIN role. Citizen-visible responses remain private behind current account/grant checks. No historical backfill or official legal outcome implied. Current state is latest version, not a mutable citation status.';
COMMENT ON COLUMN public.citation_review_events.command_id IS
  'Admin operation reference scoped to this request. API must compare officer, expected version, target status and exact public response for replay, then return original event receipt rather than latest state. Do not automatically retry uncertain operations.';
COMMENT ON COLUMN public.citation_review_events.officer_id IS
  'Internal actor reference; API must derive from authenticated officer identity and recheck current ADMIN. Do not expose full officer profiles or treat this field alone as token authorization.';
COMMENT ON COLUMN public.citation_review_events.public_response IS
  'Citizen-visible prototype written response, not an internal note or a financial/legal action. Null before RESPONDED. Do not log its content or disclose it without current access checks.';
COMMENT ON COLUMN public.citation_review_events.recorded_at IS
  'Server recording time in TIMESTAMPTZ; not a legal effective date, guarantee of notice, legacy citation timestamp conversion, or tamper-proof clock. Event version determines workflow order.';

DO $empty_install_guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.citation_review_requests)
     OR EXISTS (SELECT 1 FROM public.citation_review_events) THEN
    RAISE EXCEPTION 'New citation review tables must be empty at installation.';
  END IF;
END
$empty_install_guard$;

COMMIT;

-- After APPROVED installation with writers stopped, expected:
-- database police_app_rebuild_012_test; true; true; 0; 0; 4; 7.
SELECT
  current_database() AS database_name,
  to_regclass('public.citation_review_requests') IS NOT NULL AS review_requests_created,
  to_regclass('public.citation_review_events') IS NOT NULL AS review_events_created,
  (SELECT count(*) FROM public.citation_review_requests) AS initial_request_rows,
  (SELECT count(*) FROM public.citation_review_events) AS initial_event_rows,
  (SELECT count(*) FROM pg_constraint
    WHERE conrelid IN ('public.citation_review_requests'::regclass,
                       'public.citation_review_events'::regclass)
      AND contype = 'f' AND convalidated) AS validated_new_foreign_keys,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citation_review_requests'::regclass,
                      'public.citation_review_events'::regclass)
      AND tgname IN ('cit_review_request_guard', 'cit_review_request_seed',
                     'cit_review_requests_no_mutation', 'cit_review_requests_no_truncate',
                     'cit_review_event_guard', 'cit_review_events_no_mutation',
                     'cit_review_events_no_truncate')
      AND NOT tgisinternal AND tgenabled = 'O') AS enabled_review_triggers;
