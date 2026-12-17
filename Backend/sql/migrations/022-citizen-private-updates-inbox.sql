-- 022-citizen-private-updates-inbox.sql
-- DRAFT ONLY. NOT EXECUTED. EXPLICIT APPROVAL REQUIRED.
-- ISOLATED TEST DATABASE ONLY: police_app_rebuild_012_test.
-- Pair with the coordinated inbox backend/mobile bundle before runtime use/tests.
-- Stop backend and other writers before APPROVED installation; execute once only.
--
-- PROPOSED SCOPE:
-- * Two initially EMPTY tables: future citizen updates and per-recipient seen rows.
-- * Five new capture triggers: help insert, actual help status change, effective
--   dispatch-assignment/ETA change, report progress insert, review progress insert.
-- * Six new inbox-table guards. Existing dispatch alerts, report progress capture,
--   review guards and their functions are preserved, not replaced or disabled.
-- * No backfill, new test requests, synthetic updates, new grants or test actions.
--   Earlier walkthroughs will NOT appear as newly delivered inbox updates.
-- * Foreground in-app list/count/refresh/open-record only. No device push, SMS,
--   email, closed-app delivery, guaranteed delivery or proof of reading/service.
-- * Seen means a separately recorded UI acknowledgement, NOT request status,
--   dispatch acceptance, arrival, payment, legal notice or receipt confirmation.
-- * No writes to existing request contents/statuses, assignments, ETAs, citations,
--   money, grants, payment receipts, report receipts, photo bytes or stored sessions.
-- * Future source writes and generated updates share their transaction. Capture
--   failure rolls the source write back; it does not silently claim delivery.
-- * Once referenced, source rows cannot be deleted while retained inbox rows exist.
--   There is no inbox delete, bulk-seen, unseen reset or retention-cleanup feature.
-- * Ordinary update/delete/truncate is rejected on both new tables. This is NOT
--   protection against a database owner or an independent tamper-proof audit log.
--
-- EVENT CONTENT:
-- Only source references, recorded statuses/dispatch version and server recording
-- time. No report descriptions, review reasons/responses, officer names/IDs, unit
-- names, assignment reasons, images, coordinates, tokens or payment details copied.
-- Fresh source details must be read through their EXISTING authorization routes.
-- New times are TIMESTAMPTZ; legacy timestamps are not converted/reinterpreted.
-- A dispatch notification does not calculate ETA or claim unit availability.
-- Changes only to dispatch reason/version/recorded_at do not create an update.
-- Changes to assignee, ETA minutes or eta_recorded_at do. Version is a snapshot,
-- not an independent assignment history key or a guarantee of transition validity.
--
-- OWNERSHIP:
-- A recipient is captured from the source's current citizen owner, never the API
-- body. Legacy unowned/orphan-owner help/report rows are skipped, not backfilled,
-- reassigned or made to fail the old NOT VALID owner FK solely for this feature.
-- Existing accounts may be inactive at capture; access is denied while inactive.
-- The recipient UUID deliberately has no extra account FK: its source ownership
-- and account existence are checked by the guard; avoiding another account FK
-- avoids adding account-row KEY SHARE locks to existing source-write lock order.
-- Source FKs and guarded provenance bind records; this is NOT API authorization.
-- Old-recipient updates do NOT move to a newly assigned source owner automatically.
-- API authorization must also check CURRENT source ownership/grants on every read.
--
-- FOLLOWING APPLICATION BUNDLE CONTRACT (NOT IMPLEMENTED BY THIS SQL):
-- A. Authenticated citizen identity comes from verified middleware. Current active
--    account required for context/list/count/detail/seen and foreground re-entry.
--    API and mutation guards use explicit READ COMMITTED and bounded timeouts.
-- B. Apply the SAME current-access predicate to list, unseen count, single-update
--    read, seen write and read-back. Possession of an update/source ID is not access:
--    1. n.citizen_id = current caller;
--    2. help source: help_requests.citizen_user_id = caller;
--    3. report source: join report event -> report with citizen_user_id = caller;
--    4. review source: join review request owned by caller AND current ACTIVE
--       citizen_citation_access for that request's citation and same caller.
--    No old grant, cached receipt or inbox snapshot overrides a current revocation.
-- C. Source-backed generic labels only. Fetch public response/details separately
--    through reauthorized source APIs; do not expose admin/internal note fields.
-- D. Paginate by descending update ID using a validated decimal-string cursor.
--    Transmit BIGINT IDs and count(*) as decimal strings, not lossy JS numbers.
--    IDs order recorded inserts, not global transaction commit order/delivery time.
-- E. Mark ONE update seen only after explicit user action. Lock active account
--    first, authorize source (and current grant), then insert using ON CONFLICT
--    (update_id,citizen_id) DO NOTHING. Return original saved seen_at on replay.
--    NEVER UPDATE an existing seen row or automatically mark on list/open/focus.
-- F. Uncertain seen outcome: reauthorize and read back the SAME update. No bulk
--    fallback, new event/reference, hidden retry, source status change or clearing.
-- G. New API never inserts update events; only the installed source hooks do so.
--    No fabricated updates to populate an empty screen or replay historical rows.
-- H. Deep links pass validated IDs to source screens, which reauthorize again.
--    Hide protected list/count/detail views on blur/background/identity change;
--    do not print tokens or private records to logs or cache them across accounts.
-- I. No source changes, grants, session clearing or photo cleanup during inbox
--    testing without separately approved, named saved actions. Preserve all fixtures.
-- J. Functions SECURITY INVOKER; no role grants/RLS/security settings are changed.
--    Review backend privileges before restart, including new identity sequence.
--    Trigger-depth check only guards accidental direct insertion; it is NOT an
--    authentication mechanism or proof against privileged SQL/schema changes.
--
-- PostgreSQL 18 references:
-- https://www.postgresql.org/docs/18/trigger-definition.html
-- https://www.postgresql.org/docs/18/functions-info.html

BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';

DO $database_guard$
DECLARE object_name TEXT;
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Migration 022 requires police_app_rebuild_012_test.';
  END IF;
  FOREACH object_name IN ARRAY ARRAY[
    'citizen_accounts','citizen_citation_access','help_requests',
    'help_request_dispatch','citizen_reports','citizen_report_status_events',
    'citation_review_requests','citation_review_events'
  ] LOOP
    IF to_regclass('public.' || object_name) IS NULL THEN
      RAISE EXCEPTION 'Required inbox source table % is unavailable.', object_name;
    END IF;
  END LOOP;
END
$database_guard$;

LOCK TABLE public.citizen_accounts, public.citizen_citation_access,
  public.help_requests, public.help_request_dispatch, public.citizen_reports,
  public.citizen_report_status_events, public.citation_review_requests,
  public.citation_review_events IN SHARE ROW EXCLUSIVE MODE;

DO $schema_guard$
DECLARE expected RECORD; object_name TEXT;
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_class
    WHERE oid IN ('public.citizen_accounts'::regclass,
      'public.citizen_citation_access'::regclass,'public.help_requests'::regclass,
      'public.help_request_dispatch'::regclass,'public.citizen_reports'::regclass,
      'public.citizen_report_status_events'::regclass,
      'public.citation_review_requests'::regclass,'public.citation_review_events'::regclass)
      AND relkind <> 'r'
  ) THEN RAISE EXCEPTION 'Expected ordinary inbox source tables; inspect before installing.'; END IF;

  FOR expected IN
    SELECT * FROM (VALUES
      ('citizen_accounts','id','uuid','NO'),
      ('citizen_accounts','active','bool','NO'),
      ('citizen_citation_access','citizen_id','uuid','NO'),
      ('citizen_citation_access','citation_id','uuid','NO'),
      ('citizen_citation_access','active','bool','NO'),
      ('help_requests','id','uuid','NO'),
      ('help_requests','citizen_user_id','uuid','YES'),
      ('help_requests','request_number','text','NO'),
      ('help_requests','status','text','NO'),
      ('help_requests','created_at','timestamp','NO'),
      ('help_requests','updated_at','timestamp','NO'),
      ('help_request_dispatch','request_id','uuid','NO'),
      ('help_request_dispatch','assigned_officer_id','uuid','YES'),
      ('help_request_dispatch','assigned_unit_id','uuid','YES'),
      ('help_request_dispatch','eta_minutes','int4','YES'),
      ('help_request_dispatch','eta_recorded_at','timestamptz','YES'),
      ('help_request_dispatch','version','int4','NO'),
      ('citizen_reports','id','uuid','NO'),
      ('citizen_reports','citizen_user_id','uuid','YES'),
      ('citizen_report_status_events','event_id','int8','NO'),
      ('citizen_report_status_events','report_id','uuid','NO'),
      ('citizen_report_status_events','event_kind','text','NO'),
      ('citizen_report_status_events','previous_status','text','YES'),
      ('citizen_report_status_events','recorded_status','text','NO'),
      ('citizen_report_status_events','recorded_at','timestamptz','NO'),
      ('citation_review_requests','id','uuid','NO'),
      ('citation_review_requests','citizen_id','uuid','NO'),
      ('citation_review_requests','citation_id','uuid','NO'),
      ('citation_review_events','review_id','uuid','NO'),
      ('citation_review_events','version','int4','NO'),
      ('citation_review_events','previous_status','text','YES'),
      ('citation_review_events','status','text','NO'),
      ('citation_review_events','recorded_at','timestamptz','NO')
    ) AS required(table_name,column_name,udt_name,is_nullable)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema='public' AND c.table_name=expected.table_name
        AND c.column_name=expected.column_name AND c.udt_name=expected.udt_name
        AND c.is_nullable=expected.is_nullable
    ) THEN RAISE EXCEPTION 'Inbox source schema differs: %.%.',
      expected.table_name,expected.column_name; END IF;
  END LOOP;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.help_requests'::regclass AND contype='p'
      AND pg_get_constraintdef(oid)='PRIMARY KEY (id)')
  OR NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.citizen_report_status_events'::regclass AND contype='p'
      AND pg_get_constraintdef(oid)='PRIMARY KEY (event_id)')
  OR NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.citation_review_events'::regclass AND contype='p'
      AND pg_get_constraintdef(oid)='PRIMARY KEY (review_id, version)') THEN
    RAISE EXCEPTION 'Expected inbox source primary keys are unavailable.';
  END IF;

  IF (SELECT count(*) FROM pg_trigger WHERE tgrelid='public.help_requests'::regclass
    AND tgname='help_request_dispatch_alert' AND NOT tgisinternal AND tgenabled='O')<>1
  OR (SELECT count(*) FROM pg_trigger WHERE tgrelid='public.citizen_reports'::regclass
    AND tgname IN ('citizen_report_capture_insert','citizen_report_capture_status')
    AND NOT tgisinternal AND tgenabled='O')<>2
  OR (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citation_review_requests'::regclass,
                     'public.citation_review_events'::regclass)
    AND tgname IN ('cit_review_request_guard','cit_review_request_seed',
      'cit_review_requests_no_mutation','cit_review_requests_no_truncate',
      'cit_review_event_guard','cit_review_events_no_mutation','cit_review_events_no_truncate')
    AND NOT tgisinternal AND tgenabled='O')<>7 THEN
    RAISE EXCEPTION 'Expected existing help/report/review guards are not enabled. Inspect; do not replace.';
  END IF;

  FOREACH object_name IN ARRAY ARRAY[
    'citizen_update_events','citizen_update_events_pkey',
    'citizen_update_events_id_seq','citizen_update_events_recipient_key',
    'citizen_update_events_owner_idx','citizen_update_events_report_source_key',
    'citizen_update_events_review_source_key','citizen_update_events_help_submit_key',
    'citizen_update_seen','citizen_update_seen_pkey'
  ] LOOP
    IF to_regclass('public.' || object_name) IS NOT NULL THEN
      RAISE EXCEPTION 'Inbox object % already exists. Inspect; do not rerun.',object_name;
    END IF;
  END LOOP;
  FOREACH object_name IN ARRAY ARRAY[
    'guard_citizen_update_event_insert','guard_citizen_update_seen_insert',
    'reject_citizen_update_mutation','capture_citizen_help_update',
    'capture_citizen_dispatch_update','capture_citizen_report_update',
    'capture_citizen_review_update'
  ] LOOP
    IF to_regprocedure('public.' || object_name || '()') IS NOT NULL THEN
      RAISE EXCEPTION 'Inbox function % already exists. Inspect; do not overwrite.',object_name;
    END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_trigger
    WHERE tgrelid IN ('public.help_requests'::regclass,'public.help_request_dispatch'::regclass,
      'public.citizen_report_status_events'::regclass,'public.citation_review_events'::regclass)
    AND NOT tgisinternal AND tgname IN ('citizen_up_help_insert','citizen_up_help_status',
      'citizen_up_dispatch','citizen_up_report','citizen_up_review')) THEN
    RAISE EXCEPTION 'Inbox capture trigger already exists. Inspect; do not replace.';
  END IF;
END
$schema_guard$;

CREATE TABLE public.citizen_update_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  citizen_id UUID NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('HELP_SUBMITTED','HELP_STATUS_CHANGED',
    'HELP_ASSIGNMENT_UPDATED','REPORT_SUBMITTED','REPORT_STATUS_CHANGED',
    'CITATION_REVIEW_PROGRESS')),
  help_request_id UUID REFERENCES public.help_requests(id) ON DELETE RESTRICT,
  help_dispatch_version INTEGER CHECK (help_dispatch_version BETWEEN 1 AND 2147483646),
  report_event_id BIGINT REFERENCES public.citizen_report_status_events(event_id) ON DELETE RESTRICT,
  review_request_id UUID,
  review_version INTEGER,
  previous_status TEXT,
  recorded_status TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT citizen_update_events_recipient_key UNIQUE (id,citizen_id),
  CONSTRAINT citizen_update_review_source_fk FOREIGN KEY (review_request_id,review_version)
    REFERENCES public.citation_review_events(review_id,version) MATCH FULL ON DELETE RESTRICT,
  CONSTRAINT citizen_update_source_shape CHECK (
    (kind IN ('HELP_SUBMITTED','HELP_STATUS_CHANGED','HELP_ASSIGNMENT_UPDATED')
      AND help_request_id IS NOT NULL AND report_event_id IS NULL
      AND review_request_id IS NULL AND review_version IS NULL
      AND ((kind='HELP_SUBMITTED' AND previous_status IS NULL AND help_dispatch_version IS NULL)
        OR (kind='HELP_STATUS_CHANGED' AND previous_status IS NOT NULL
          AND previous_status IS DISTINCT FROM recorded_status AND help_dispatch_version IS NULL)
        OR (kind='HELP_ASSIGNMENT_UPDATED' AND previous_status IS NULL
          AND help_dispatch_version IS NOT NULL)))
    OR
    (kind IN ('REPORT_SUBMITTED','REPORT_STATUS_CHANGED') AND report_event_id IS NOT NULL
      AND help_request_id IS NULL AND help_dispatch_version IS NULL
      AND review_request_id IS NULL AND review_version IS NULL
      AND ((kind='REPORT_SUBMITTED' AND previous_status IS NULL)
        OR (kind='REPORT_STATUS_CHANGED' AND previous_status IS NOT NULL
          AND previous_status IS DISTINCT FROM recorded_status)))
    OR
    (kind='CITATION_REVIEW_PROGRESS' AND review_request_id IS NOT NULL
      AND review_version IS NOT NULL AND review_version BETWEEN 1 AND 3
      AND help_request_id IS NULL AND help_dispatch_version IS NULL AND report_event_id IS NULL)
  )
);
CREATE INDEX citizen_update_events_owner_idx
  ON public.citizen_update_events(citizen_id,id DESC);
CREATE UNIQUE INDEX citizen_update_events_report_source_key
  ON public.citizen_update_events(report_event_id) WHERE report_event_id IS NOT NULL;
CREATE UNIQUE INDEX citizen_update_events_review_source_key
  ON public.citizen_update_events(review_request_id,review_version)
  WHERE review_request_id IS NOT NULL;
CREATE UNIQUE INDEX citizen_update_events_help_submit_key
  ON public.citizen_update_events(help_request_id) WHERE kind='HELP_SUBMITTED';

CREATE TABLE public.citizen_update_seen (
  update_id BIGINT NOT NULL,
  citizen_id UUID NOT NULL,
  seen_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (update_id,citizen_id),
  CONSTRAINT citizen_update_seen_recipient_fk FOREIGN KEY (update_id,citizen_id)
    REFERENCES public.citizen_update_events(id,citizen_id) ON DELETE RESTRICT
);

CREATE FUNCTION public.guard_citizen_update_event_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
DECLARE expected_owner UUID; expected_status TEXT; expected_previous TEXT;
  expected_kind TEXT; current_dispatch_version INTEGER;
BEGIN
  IF current_database()<>'police_app_rebuild_012_test' OR pg_trigger_depth()<2 THEN
    RAISE EXCEPTION 'Citizen inbox events require installed source-trigger capture in the isolated database.';
  END IF;
  IF NEW.help_request_id IS NOT NULL THEN
    SELECT citizen_user_id,status INTO expected_owner,expected_status
      FROM public.help_requests WHERE id=NEW.help_request_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Inbox help source is unavailable.'; END IF;
    IF NEW.kind='HELP_ASSIGNMENT_UPDATED' THEN
      SELECT version INTO current_dispatch_version FROM public.help_request_dispatch
        WHERE request_id=NEW.help_request_id;
      IF NOT FOUND OR NEW.help_dispatch_version IS DISTINCT FROM current_dispatch_version THEN
        RAISE EXCEPTION 'Inbox dispatch source version differs.';
      END IF;
    ELSIF NEW.kind NOT IN ('HELP_SUBMITTED','HELP_STATUS_CHANGED') THEN
      RAISE EXCEPTION 'Inbox help source kind differs.';
    END IF;
    IF NEW.recorded_status IS DISTINCT FROM expected_status THEN
      RAISE EXCEPTION 'Inbox help snapshot differs from its source.';
    END IF;
  ELSIF NEW.report_event_id IS NOT NULL THEN
    SELECT r.citizen_user_id,e.recorded_status,e.previous_status,
      CASE e.event_kind WHEN 'SUBMISSION_RECORDED' THEN 'REPORT_SUBMITTED'
        WHEN 'STATUS_CHANGED' THEN 'REPORT_STATUS_CHANGED' END
      INTO expected_owner,expected_status,expected_previous,expected_kind
      FROM public.citizen_report_status_events e
      JOIN public.citizen_reports r ON r.id=e.report_id WHERE e.event_id=NEW.report_event_id;
    IF NOT FOUND OR NEW.kind IS DISTINCT FROM expected_kind
      OR NEW.recorded_status IS DISTINCT FROM expected_status
      OR NEW.previous_status IS DISTINCT FROM expected_previous THEN
      RAISE EXCEPTION 'Inbox report snapshot differs from its source.';
    END IF;
  ELSIF NEW.review_request_id IS NOT NULL THEN
    SELECT r.citizen_id,e.status,e.previous_status
      INTO expected_owner,expected_status,expected_previous
      FROM public.citation_review_events e
      JOIN public.citation_review_requests r ON r.id=e.review_id
      WHERE e.review_id=NEW.review_request_id AND e.version=NEW.review_version;
    IF NOT FOUND OR NEW.kind IS DISTINCT FROM 'CITATION_REVIEW_PROGRESS'
      OR NEW.recorded_status IS DISTINCT FROM expected_status
      OR NEW.previous_status IS DISTINCT FROM expected_previous THEN
      RAISE EXCEPTION 'Inbox review snapshot differs from its source.';
    END IF;
  ELSE RAISE EXCEPTION 'Inbox source is required.';
  END IF;
  IF expected_owner IS NULL OR NEW.citizen_id IS DISTINCT FROM expected_owner
     OR NOT EXISTS (SELECT 1 FROM public.citizen_accounts WHERE id=expected_owner) THEN
    RAISE EXCEPTION 'Inbox recipient differs from the source owner.';
  END IF;
  NEW.recorded_at:=clock_timestamp();
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.guard_citizen_update_seen_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
DECLARE n public.citizen_update_events%ROWTYPE;
BEGIN
  IF current_database()<>'police_app_rebuild_012_test'
     OR current_setting('transaction_isolation')<>'read committed' THEN
    RAISE EXCEPTION 'Citizen inbox acknowledgement requires isolated READ COMMITTED scope.';
  END IF;
  PERFORM 1 FROM public.citizen_accounts
    WHERE id=NEW.citizen_id AND active=TRUE FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Current active citizen access is required.'; END IF;
  SELECT * INTO n FROM public.citizen_update_events
    WHERE id=NEW.update_id AND citizen_id=NEW.citizen_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Inbox update is unavailable.'; END IF;
  IF n.help_request_id IS NOT NULL THEN
    PERFORM 1 FROM public.help_requests
      WHERE id=n.help_request_id AND citizen_user_id=NEW.citizen_id FOR SHARE;
  ELSIF n.report_event_id IS NOT NULL THEN
    PERFORM 1 FROM public.citizen_report_status_events e
      JOIN public.citizen_reports r ON r.id=e.report_id
      WHERE e.event_id=n.report_event_id AND r.citizen_user_id=NEW.citizen_id FOR SHARE OF r;
  ELSE
    PERFORM 1 FROM public.citation_review_requests r
      JOIN public.citizen_citation_access a ON a.citizen_id=r.citizen_id
        AND a.citation_id=r.citation_id AND a.active=TRUE
      WHERE r.id=n.review_request_id AND r.citizen_id=NEW.citizen_id FOR SHARE OF a;
  END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Current inbox source access is required.'; END IF;
  NEW.seen_at:=clock_timestamp();
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.reject_citizen_update_mutation()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
BEGIN
  RAISE EXCEPTION 'Citizen updates and seen acknowledgements cannot be updated, deleted or truncated through ordinary writes.';
END
$function$;

CREATE FUNCTION public.capture_citizen_help_update()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
BEGIN
  IF NEW.citizen_user_id IS NULL OR NOT EXISTS
    (SELECT 1 FROM public.citizen_accounts WHERE id=NEW.citizen_user_id) THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' THEN
    INSERT INTO public.citizen_update_events
      (citizen_id,kind,help_request_id,recorded_status)
    VALUES (NEW.citizen_user_id,'HELP_SUBMITTED',NEW.id,NEW.status);
  ELSIF TG_OP='UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.citizen_update_events
      (citizen_id,kind,help_request_id,previous_status,recorded_status)
    VALUES (NEW.citizen_user_id,'HELP_STATUS_CHANGED',NEW.id,OLD.status,NEW.status);
  END IF;
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.capture_citizen_dispatch_update()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
DECLARE owner_id UUID; current_status TEXT;
BEGIN
  IF TG_OP='UPDATE' THEN
    IF OLD.assigned_officer_id IS NOT DISTINCT FROM NEW.assigned_officer_id
       AND OLD.assigned_unit_id IS NOT DISTINCT FROM NEW.assigned_unit_id
       AND OLD.eta_minutes IS NOT DISTINCT FROM NEW.eta_minutes
       AND OLD.eta_recorded_at IS NOT DISTINCT FROM NEW.eta_recorded_at THEN RETURN NEW; END IF;
  END IF;
  SELECT h.citizen_user_id,h.status INTO owner_id,current_status
    FROM public.help_requests h JOIN public.citizen_accounts a ON a.id=h.citizen_user_id
    WHERE h.id=NEW.request_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  INSERT INTO public.citizen_update_events
    (citizen_id,kind,help_request_id,help_dispatch_version,recorded_status)
  VALUES (owner_id,'HELP_ASSIGNMENT_UPDATED',NEW.request_id,NEW.version,current_status);
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.capture_citizen_report_update()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
DECLARE owner_id UUID;
BEGIN
  SELECT r.citizen_user_id INTO owner_id FROM public.citizen_reports r
    JOIN public.citizen_accounts a ON a.id=r.citizen_user_id WHERE r.id=NEW.report_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  INSERT INTO public.citizen_update_events
    (citizen_id,kind,report_event_id,previous_status,recorded_status)
  VALUES (owner_id,CASE NEW.event_kind WHEN 'SUBMISSION_RECORDED' THEN 'REPORT_SUBMITTED'
    WHEN 'STATUS_CHANGED' THEN 'REPORT_STATUS_CHANGED' END,
    NEW.event_id,NEW.previous_status,NEW.recorded_status);
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.capture_citizen_review_update()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
DECLARE owner_id UUID;
BEGIN
  SELECT r.citizen_id INTO owner_id FROM public.citation_review_requests r
    JOIN public.citizen_accounts a ON a.id=r.citizen_id WHERE r.id=NEW.review_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  INSERT INTO public.citizen_update_events
    (citizen_id,kind,review_request_id,review_version,previous_status,recorded_status)
  VALUES (owner_id,'CITATION_REVIEW_PROGRESS',NEW.review_id,NEW.version,
    NEW.previous_status,NEW.status);
  RETURN NEW;
END
$function$;

CREATE TRIGGER citizen_up_event_guard BEFORE INSERT ON public.citizen_update_events
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_update_event_insert();
CREATE TRIGGER citizen_up_events_no_mutation BEFORE UPDATE OR DELETE ON public.citizen_update_events
  FOR EACH ROW EXECUTE FUNCTION public.reject_citizen_update_mutation();
CREATE TRIGGER citizen_up_events_no_truncate BEFORE TRUNCATE ON public.citizen_update_events
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citizen_update_mutation();
CREATE TRIGGER citizen_up_seen_guard BEFORE INSERT ON public.citizen_update_seen
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_update_seen_insert();
CREATE TRIGGER citizen_up_seen_no_mutation BEFORE UPDATE OR DELETE ON public.citizen_update_seen
  FOR EACH ROW EXECUTE FUNCTION public.reject_citizen_update_mutation();
CREATE TRIGGER citizen_up_seen_no_truncate BEFORE TRUNCATE ON public.citizen_update_seen
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citizen_update_mutation();

CREATE TRIGGER citizen_up_help_insert AFTER INSERT ON public.help_requests
  FOR EACH ROW EXECUTE FUNCTION public.capture_citizen_help_update();
CREATE TRIGGER citizen_up_help_status AFTER UPDATE ON public.help_requests
  FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.capture_citizen_help_update();
CREATE TRIGGER citizen_up_dispatch AFTER INSERT OR UPDATE ON public.help_request_dispatch
  FOR EACH ROW EXECUTE FUNCTION public.capture_citizen_dispatch_update();
CREATE TRIGGER citizen_up_report AFTER INSERT ON public.citizen_report_status_events
  FOR EACH ROW EXECUTE FUNCTION public.capture_citizen_report_update();
CREATE TRIGGER citizen_up_review AFTER INSERT ON public.citation_review_events
  FOR EACH ROW EXECUTE FUNCTION public.capture_citizen_review_update();

COMMENT ON TABLE public.citizen_update_events IS
  'Future-only private in-app source updates, not push delivery or proof of service. Recipient snapshot/source ownership are guarded; APIs MUST also check current active account, current source owner, and current active citation grant for reviews on every list/count/read/seen operation. No reasons/descriptions/images/payment data copied. Source changes and captures commit/rollback together. No historical backfill or delete API; referenced sources are retained. Not tamper-proof against a database owner.';
COMMENT ON COLUMN public.citizen_update_events.citizen_id IS
  'Source-owner UUID snapshot checked by insert guard, deliberately no additional account FK/lock in source transactions. Not authorization: current active account and source ownership/grant are mandatory on every API use. Old events do not transfer to a new owner.';
COMMENT ON COLUMN public.citizen_update_events.help_dispatch_version IS
  'Current dispatch version captured when an effective assignment/ETA change was observed. Not a unique assignment history, arrival guarantee, or audit of every version/reason-only edit.';
COMMENT ON COLUMN public.citizen_update_events.recorded_at IS
  'Server capture time, not delivery/read time, incident occurrence, guaranteed notice or conversion of a legacy timestamp. Use validated decimal-string id for pagination, not JS number or assumed commit ordering.';
COMMENT ON TABLE public.citizen_update_seen IS
  'One explicit UI-seen acknowledgement for an update and its fixed recipient. Current source access required. Idempotent API inserts use ON CONFLICT DO NOTHING, then return original seen_at; never UPDATE. Not request acknowledgement, dispatch, legal notice or proof a human read anything. No automatic bulk-seen or reset.';

DO $empty_install_guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.citizen_update_events)
     OR EXISTS (SELECT 1 FROM public.citizen_update_seen) THEN
    RAISE EXCEPTION 'New inbox tables must be empty at installation.';
  END IF;
END
$empty_install_guard$;

COMMIT;

-- After APPROVED first installation with writers stopped, expected:
-- police_app_rebuild_012_test; true; true; 0; 0; 4; 5; 6; 1; 2; 7.
SELECT current_database() AS database_name,
  to_regclass('public.citizen_update_events') IS NOT NULL AS update_events_created,
  to_regclass('public.citizen_update_seen') IS NOT NULL AS seen_acknowledgements_created,
  (SELECT count(*) FROM public.citizen_update_events) AS initial_update_rows,
  (SELECT count(*) FROM public.citizen_update_seen) AS initial_seen_rows,
  (SELECT count(*) FROM pg_constraint
    WHERE conrelid IN ('public.citizen_update_events'::regclass,'public.citizen_update_seen'::regclass)
      AND contype='f' AND convalidated) AS validated_new_foreign_keys,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.help_requests'::regclass,'public.help_request_dispatch'::regclass,
      'public.citizen_report_status_events'::regclass,'public.citation_review_events'::regclass)
      AND tgname IN ('citizen_up_help_insert','citizen_up_help_status','citizen_up_dispatch',
        'citizen_up_report','citizen_up_review') AND NOT tgisinternal AND tgenabled='O') AS enabled_capture_triggers,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_update_events'::regclass,'public.citizen_update_seen'::regclass)
      AND tgname IN ('citizen_up_event_guard','citizen_up_events_no_mutation',
        'citizen_up_events_no_truncate','citizen_up_seen_guard','citizen_up_seen_no_mutation',
        'citizen_up_seen_no_truncate') AND NOT tgisinternal AND tgenabled='O') AS enabled_inbox_guard_triggers,
  (SELECT count(*) FROM pg_trigger WHERE tgrelid='public.help_requests'::regclass
    AND tgname='help_request_dispatch_alert' AND NOT tgisinternal AND tgenabled='O') AS preserved_help_alert_triggers,
  (SELECT count(*) FROM pg_trigger WHERE tgrelid='public.citizen_reports'::regclass
    AND tgname IN ('citizen_report_capture_insert','citizen_report_capture_status')
    AND NOT tgisinternal AND tgenabled='O') AS preserved_report_capture_triggers,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citation_review_requests'::regclass,'public.citation_review_events'::regclass)
      AND tgname IN ('cit_review_request_guard','cit_review_request_seed',
        'cit_review_requests_no_mutation','cit_review_requests_no_truncate',
        'cit_review_event_guard','cit_review_events_no_mutation','cit_review_events_no_truncate')
      AND NOT tgisinternal AND tgenabled='O') AS preserved_review_guard_triggers;
