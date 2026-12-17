-- 027-citizen-report-reply-inbox-updates.sql
-- DRAFT ONLY. NOT EXECUTED. EXPLICIT APPROVAL REQUIRED.
-- ISOLATED DATABASE ONLY: police_app_rebuild_012_test.
-- Stop backend/other writers before APPROVED coordinated installation.
-- Execute ONCE only, after reviewed source application and both compilations.
-- Do NOT rerun 022/026. This draft does not install the required API/mobile code.
--
-- PROPOSED SCOPE:
-- * One private Updates-inbox entry for each FUTURE ADMIN report-thread message.
--   The message and metadata event commit together or roll back together.
-- * Capture only a new source message INSERT, never GET, polling, receipt recovery
--   or an exact command replay that returns an already-stored message. A unique
--   source-message index prevents duplicate inbox rows; failures are not suppressed.
-- * Existing messages, threads, inbox events and seen acknowledgements are untouched.
--   No backfill, historical reply alerts, messages, seed, test or source re-submission.
-- * Metadata only: recipient, source message ID, kind, fixed update marker and server
--   recording time. No message text, officer ID/profile, token or credential copy.
-- * New kind REPORT_ADMIN_REPLY has recorded_status ADMIN_REPLY_RECORDED, not a
--   fabricated report status. It never reopens/closes/assigns/dispatches a report.
-- * Owner/active-account/version-checked private list/detail/count/acknowledgement;
--   link opens the exact report's message workspace only AFTER current authorization.
--   Possession of event/report/message/reference IDs is not permission.
-- * Opening/viewing a thread does NOT mark its update seen. Seen remains a separately
--   confirmed acknowledgement of ONE original update, with its original receipt.
-- * In-app/foreground/manual refresh only. No push, SMS, email, guaranteed delivery,
--   emergency monitoring, verified identity or production-readiness claim.
--
-- DATABASE DELTA:
-- 1. Add citizen_update_events.report_message_id BIGINT NULL, WITHOUT a default;
--    one validated RESTRICT FK to citizen_report_thread_messages(id), and one unique
--    partial index for non-NULL source IDs. Existing source columns stay unchanged.
-- 2. Replace ONLY the reviewed event kind and source-shape CHECK constraints to
--    include the new mutually-exclusive source case. Preserve their old branches.
-- 3. Extend ONLY guard_citizen_update_event_insert and
--    guard_citizen_update_seen_insert, after checking the EXACT reviewed original
--    body fingerprints and invoker/search-path properties. Existing help/report/
--    citation-review branches retain their behavior. The mutation-rejection function
--    and all six existing inbox guard triggers are NOT replaced/disabled.
-- 4. Add ONE new SECURITY INVOKER capture function and ONE AFTER INSERT trigger on
--    citizen_report_thread_messages, restricted to sender_kind ADMIN.
--    All six existing message guards remain. There are then SEVEN non-internal
--    enabled triggers across the two report-message tables, not six.
-- 5. Preserve the five existing inbox source-capture triggers, original message and
--    seen receipts, history, timestamp semantics, accounts, roles, grants, passwords,
--    profile/security counters, photos, staging, exports and all other records.
--    No UPDATE/DELETE of an existing business row is used for installation.
-- 6. No RLS, privileges, backend roles, auth, transport, logging or package change.
--    MD5 below identifies reviewed FUNCTION SOURCE TEXT, not a password fingerprint,
--    signature or proof against a privileged database owner who bypasses guards.
--
-- COORDINATED APPLICATION CONTRACT -- NOT IMPLEMENTED BY SQL:
-- A. Update BOTH the inbox readers/parsers and the report-message service readiness
--    query before restarting. The old 026 service requires exactly six message
--    triggers and MUST NOT be left paired with this seven-trigger installation.
--    Require the six NAMED original message guards plus the new reply capture; keep
--    all current role/owner/version checks and exact original receipt behavior.
--    Inbox readiness must also confirm the new FK/index/column/capture installation.
-- B. New list/detail/count/seen visibility joins update.report_message_id -> retained
--    ADMIN message -> immutable thread -> report STILL owned by that thread citizen,
--    with update.citizen_id=current middleware actor, active account and CURRENT JWT
--    credentialVersion. Do not infer ownership from the message sender, email/name,
--    report number, client route params or an old cached profile.
-- C. On READ/ACK require the STORED sender_kind ADMIN, NOT the sender officer's current
--    role: a later demotion must not rewrite/hide a previously valid reply solely
--    for that reason. NEW administrator sends still require current database ADMIN
--    and current thread-owner/report access under the reviewed 026 lock order.
--    Deactivated owner or changed report ownership suspends thread/update access;
--    there is no transfer, new-owner inheritance or privilege-bypass recovery route.
-- D. Add an explicit REPORT_ADMIN_REPLY DTO/parser/title/navigation case. The old
--    client would incorrectly classify an unknown REPORT_* kind as a report-status
--    event. Safely return report UUID/number and a BIGINT source message ID as decimal
--    TEXT, never JS Number or body text. Display 'Administrator reply recorded', not
--    a changed incident status or a promise that a citizen read the message.
-- E. Keep ALL existing kind/source DTOs and seen-receipt serialization compatible,
--    including old timestamp formatting. Do not rewrite an older acknowledgement
--    because new metadata fields were added; omit reply-only fields for old kinds.
--    Message receipt microseconds/original command text and IDs remain unchanged.
-- F. Validated navigation into the message workspace must reauthorize the exact
--    report. Auto-open may perform GETs only. Never auto-send, reserve/release a
--    command, acknowledge seen, select another actor's head or replace retained work.
--    An active message reference for another report remains protected and distinct.
-- G. Seen acknowledgement retains its reviewed actor/backend/update envelope and
--    original receipt; never treat a missing response as failure/new-reference
--    permission. Recheck current access inside the transaction and original locks.
--    No bulk seen, hidden acknowledgement, silent retry or journal reset is added.
-- H. Preserve current HTTPS-only private transport, normal versioned citizen login,
--    live ADMIN authorization, conditional session handling, background/blur hiding,
--    existing feature namespaces and reference histories. Already-authorized reads
--    cannot be retroactively erased; no instantaneous remote-hide guarantee.
-- I. Do not log message contents, request envelopes, tokens or raw SQL error DETAIL.
--    New event capture never reads/copies message_text. Existing database/proxy/crash
--    logging still needs separate review. Guards are not a tamper-proof/legal audit,
--    end-to-end encryption or a retention/compliance guarantee.
-- J. Installation grants no message test permission. A later saved walkthrough
--    needs separate approval for ONE additional synthetic ADMIN reply, explicit
--    release of that actor's already-CONFIRMED active pointer WHILE KEEPING its
--    original envelope/receipt, and ONE explicit new-update seen acknowledgement.
--    Do not repeat the existing citizen follow-up, administrator reply or report.
--
-- PostgreSQL 18 primary references:
-- https://www.postgresql.org/docs/18/sql-altertable.html
-- https://www.postgresql.org/docs/18/sql-createfunction.html
-- https://www.postgresql.org/docs/18/trigger-definition.html

BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';

DO $database_guard$
DECLARE object_name TEXT;
BEGIN
  IF current_database()<>'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Migration 027 requires police_app_rebuild_012_test.';
  END IF;
  FOREACH object_name IN ARRAY ARRAY[
    'citizen_accounts','citizen_reports','officers','citizen_update_events',
    'citizen_update_seen','citizen_report_threads','citizen_report_thread_messages',
    'help_requests','help_request_dispatch','citizen_report_status_events',
    'citation_review_requests','citation_review_events'
  ] LOOP
    IF to_regclass('public.'||object_name) IS NULL THEN
      RAISE EXCEPTION 'Required reply-inbox source % is unavailable.',object_name;
    END IF;
  END LOOP;
END
$database_guard$;

LOCK TABLE public.citizen_accounts,public.officers,public.citizen_reports,
  public.citizen_report_threads,public.citizen_report_thread_messages,
  public.citizen_update_events,public.citizen_update_seen,
  public.help_requests,public.help_request_dispatch,
  public.citizen_report_status_events,public.citation_review_requests,
  public.citation_review_events IN SHARE ROW EXCLUSIVE MODE;

DO $preflight$
DECLARE expected RECORD;
  old_kind TEXT:=$definition$CHECK ((kind = ANY (ARRAY['HELP_SUBMITTED'::text, 'HELP_STATUS_CHANGED'::text, 'HELP_ASSIGNMENT_UPDATED'::text, 'REPORT_SUBMITTED'::text, 'REPORT_STATUS_CHANGED'::text, 'CITATION_REVIEW_PROGRESS'::text])))$definition$;
  old_shape TEXT:=$definition$CHECK ((((kind = ANY (ARRAY['HELP_SUBMITTED'::text, 'HELP_STATUS_CHANGED'::text, 'HELP_ASSIGNMENT_UPDATED'::text])) AND (help_request_id IS NOT NULL) AND (report_event_id IS NULL) AND (review_request_id IS NULL) AND (review_version IS NULL) AND (((kind = 'HELP_SUBMITTED'::text) AND (previous_status IS NULL) AND (help_dispatch_version IS NULL)) OR ((kind = 'HELP_STATUS_CHANGED'::text) AND (previous_status IS NOT NULL) AND (previous_status IS DISTINCT FROM recorded_status) AND (help_dispatch_version IS NULL)) OR ((kind = 'HELP_ASSIGNMENT_UPDATED'::text) AND (previous_status IS NULL) AND (help_dispatch_version IS NOT NULL)))) OR ((kind = ANY (ARRAY['REPORT_SUBMITTED'::text, 'REPORT_STATUS_CHANGED'::text])) AND (report_event_id IS NOT NULL) AND (help_request_id IS NULL) AND (help_dispatch_version IS NULL) AND (review_request_id IS NULL) AND (review_version IS NULL) AND (((kind = 'REPORT_SUBMITTED'::text) AND (previous_status IS NULL)) OR ((kind = 'REPORT_STATUS_CHANGED'::text) AND (previous_status IS NOT NULL) AND (previous_status IS DISTINCT FROM recorded_status)))) OR ((kind = 'CITATION_REVIEW_PROGRESS'::text) AND (review_request_id IS NOT NULL) AND (review_version IS NOT NULL) AND ((review_version >= 1) AND (review_version <= 3)) AND (help_request_id IS NULL) AND (help_dispatch_version IS NULL) AND (report_event_id IS NULL))))$definition$;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_class
    WHERE oid IN ('public.citizen_update_events'::regclass,
      'public.citizen_update_seen'::regclass,'public.citizen_report_threads'::regclass,
      'public.citizen_report_thread_messages'::regclass) AND relkind<>'r') THEN
    RAISE EXCEPTION 'Expected ordinary inbox/message tables. Review before installation.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
    ('citizen_update_events','id','int8','NO'),
    ('citizen_update_events','citizen_id','uuid','NO'),
    ('citizen_update_events','kind','text','NO'),
    ('citizen_update_events','help_request_id','uuid','YES'),
    ('citizen_update_events','help_dispatch_version','int4','YES'),
    ('citizen_update_events','report_event_id','int8','YES'),
    ('citizen_update_events','review_request_id','uuid','YES'),
    ('citizen_update_events','review_version','int4','YES'),
    ('citizen_update_events','previous_status','text','YES'),
    ('citizen_update_events','recorded_status','text','NO'),
    ('citizen_update_events','recorded_at','timestamptz','NO'),
    ('citizen_update_seen','update_id','int8','NO'),
    ('citizen_update_seen','citizen_id','uuid','NO'),
    ('citizen_update_seen','seen_at','timestamptz','NO'),
    ('citizen_report_threads','id','uuid','NO'),
    ('citizen_report_threads','report_id','uuid','NO'),
    ('citizen_report_threads','citizen_id','uuid','NO'),
    ('citizen_report_threads','starter_command_id','uuid','NO'),
    ('citizen_report_thread_messages','id','int8','NO'),
    ('citizen_report_thread_messages','thread_id','uuid','NO'),
    ('citizen_report_thread_messages','sender_kind','text','NO'),
    ('citizen_accounts','credential_version','int4','NO')
  ) AS required(table_name,column_name,udt_name,is_nullable)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema='public' AND c.table_name=expected.table_name
        AND c.column_name=expected.column_name AND c.udt_name=expected.udt_name
        AND c.is_nullable=expected.is_nullable) THEN
      RAISE EXCEPTION 'Reply-inbox prerequisite differs: %.%. Review; do not repair.',
        expected.table_name,expected.column_name;
    END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='citizen_update_events'
      AND column_name='report_message_id') THEN
    RAISE EXCEPTION 'Reply source column already exists. Inspect; do not rerun.';
  END IF;
  IF to_regclass('public.citizen_update_events_report_message_key') IS NOT NULL
    OR to_regprocedure('public.capture_citizen_report_admin_reply_update()') IS NOT NULL
    OR EXISTS (SELECT 1 FROM pg_constraint
      WHERE conrelid='public.citizen_update_events'::regclass
        AND conname='citizen_update_report_message_fk')
    OR EXISTS (SELECT 1 FROM pg_trigger
      WHERE tgrelid='public.citizen_report_thread_messages'::regclass
        AND tgname='citizen_up_report_admin_reply' AND NOT tgisinternal) THEN
    RAISE EXCEPTION 'Reply-inbox objects already exist. Inspect; do not replace.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.citizen_update_events'::regclass
      AND conname='citizen_update_events_kind_check' AND contype='c'
      AND convalidated AND pg_get_constraintdef(oid)=old_kind)
    OR NOT EXISTS (SELECT 1 FROM pg_constraint
      WHERE conrelid='public.citizen_update_events'::regclass
        AND conname='citizen_update_source_shape' AND contype='c'
        AND convalidated AND pg_get_constraintdef(oid)=old_shape) THEN
    RAISE EXCEPTION 'Reviewed inbox kind/source CHECK differs. Inspect; do not overwrite.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
    ('guard_citizen_update_event_insert','233f7a3889c598139f72b8f6ab53808e'),
    ('guard_citizen_update_seen_insert','90d1d31da6dc15a4cd92b35f8334d404'),
    ('reject_citizen_update_mutation','bfd0266bccb3296662526ac2b394f4bd')
  ) AS required(function_name,body_md5)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      JOIN pg_language l ON l.oid=p.prolang
      WHERE n.nspname='public' AND p.proname=expected.function_name
        AND p.pronargs=0 AND p.prokind='f' AND p.prorettype='pg_catalog.trigger'::regtype
        AND l.lanname='plpgsql' AND NOT p.prosecdef AND p.provolatile='v'
        AND cardinality(p.proconfig)=1
        AND regexp_replace(p.proconfig[1],'[[:space:]]','','g')='search_path=pg_catalog,public'
        AND md5(replace(p.prosrc,chr(13)||chr(10),chr(10)))=expected.body_md5) THEN
      RAISE EXCEPTION 'Reviewed invoker guard % differs. Inspect; do not replace.',expected.function_name;
    END IF;
  END LOOP;
  IF (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_update_events'::regclass,
      'public.citizen_update_seen'::regclass) AND NOT tgisinternal)<>6
    OR (SELECT count(*) FROM pg_trigger
      WHERE tgrelid IN ('public.citizen_update_events'::regclass,
        'public.citizen_update_seen'::regclass) AND NOT tgisinternal AND tgenabled='O'
        AND tgname IN ('citizen_up_event_guard','citizen_up_events_no_mutation',
          'citizen_up_events_no_truncate','citizen_up_seen_guard',
          'citizen_up_seen_no_mutation','citizen_up_seen_no_truncate'))<>6 THEN
    RAISE EXCEPTION 'Reviewed six inbox guards differ. Do not bypass them.';
  END IF;
  IF (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_report_threads'::regclass,
      'public.citizen_report_thread_messages'::regclass) AND NOT tgisinternal)<>6
    OR (SELECT count(*) FROM pg_trigger
      WHERE tgrelid IN ('public.citizen_report_threads'::regclass,
        'public.citizen_report_thread_messages'::regclass)
        AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
          'citizen_report_thread_insert_guard','citizen_report_threads_no_mutation',
          'citizen_report_threads_no_truncate','citizen_report_thread_message_insert_guard',
          'citizen_report_thread_messages_no_mutation',
          'citizen_report_thread_messages_no_truncate'))<>6
    OR NOT EXISTS (SELECT 1 FROM pg_constraint
      WHERE conrelid='public.citizen_report_threads'::regclass
        AND conname='citizen_report_threads_first_message_fk' AND convalidated
        AND condeferrable AND condeferred) THEN
    RAISE EXCEPTION 'Reviewed 026 message/first-message guards differ. Stop for review.';
  END IF;
  IF (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.help_requests'::regclass,'public.help_request_dispatch'::regclass,
      'public.citizen_report_status_events'::regclass,'public.citation_review_events'::regclass)
      AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
        'citizen_up_help_insert','citizen_up_help_status','citizen_up_dispatch',
        'citizen_up_report','citizen_up_review'))<>5 THEN
    RAISE EXCEPTION 'Existing five inbox captures are not enabled. Inspect; do not replace.';
  END IF;
END
$preflight$;

ALTER TABLE public.citizen_update_events ADD COLUMN report_message_id BIGINT;
ALTER TABLE public.citizen_update_events
  ADD CONSTRAINT citizen_update_report_message_fk FOREIGN KEY (report_message_id)
  REFERENCES public.citizen_report_thread_messages(id)
  ON UPDATE RESTRICT ON DELETE RESTRICT;
CREATE UNIQUE INDEX citizen_update_events_report_message_key
  ON public.citizen_update_events(report_message_id)
  WHERE report_message_id IS NOT NULL;

ALTER TABLE public.citizen_update_events
  DROP CONSTRAINT citizen_update_events_kind_check,
  DROP CONSTRAINT citizen_update_source_shape,
  ADD CONSTRAINT citizen_update_events_kind_check CHECK (kind IN (
    'HELP_SUBMITTED','HELP_STATUS_CHANGED','HELP_ASSIGNMENT_UPDATED',
    'REPORT_SUBMITTED','REPORT_STATUS_CHANGED','CITATION_REVIEW_PROGRESS',
    'REPORT_ADMIN_REPLY'
  )),
  ADD CONSTRAINT citizen_update_source_shape CHECK (
    (report_message_id IS NULL AND (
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
    ))
    OR
    (kind='REPORT_ADMIN_REPLY' AND report_message_id IS NOT NULL
      AND help_request_id IS NULL AND help_dispatch_version IS NULL
      AND report_event_id IS NULL AND review_request_id IS NULL AND review_version IS NULL
      AND previous_status IS NULL AND recorded_status='ADMIN_REPLY_RECORDED')
  );

CREATE OR REPLACE FUNCTION public.guard_citizen_update_event_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
DECLARE expected_owner UUID; expected_status TEXT; expected_previous TEXT;
  expected_kind TEXT; current_dispatch_version INTEGER;
BEGIN
  IF current_database()<>'police_app_rebuild_012_test' OR pg_trigger_depth()<2 THEN
    RAISE EXCEPTION 'Citizen inbox events require installed source-trigger capture in the isolated database.';
  END IF;
  IF NEW.report_message_id IS NOT NULL THEN
    SELECT t.citizen_id INTO expected_owner
      FROM public.citizen_report_thread_messages m
      JOIN public.citizen_report_threads t ON t.id=m.thread_id
      JOIN public.citizen_reports r ON r.id=t.report_id AND r.citizen_user_id=t.citizen_id
      JOIN public.citizen_accounts a ON a.id=t.citizen_id AND a.active=TRUE
      WHERE m.id=NEW.report_message_id AND m.sender_kind='ADMIN';
    IF NOT FOUND OR NEW.kind IS DISTINCT FROM 'REPORT_ADMIN_REPLY'
      OR NEW.previous_status IS NOT NULL
      OR NEW.recorded_status IS DISTINCT FROM 'ADMIN_REPLY_RECORDED' THEN
      RAISE EXCEPTION 'Inbox administrator reply source or marker differs.';
    END IF;
  ELSIF NEW.help_request_id IS NOT NULL THEN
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

CREATE OR REPLACE FUNCTION public.guard_citizen_update_seen_insert()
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
  IF n.report_message_id IS NOT NULL THEN
    PERFORM 1 FROM public.citizen_report_thread_messages m
      JOIN public.citizen_report_threads t ON t.id=m.thread_id
      JOIN public.citizen_reports r ON r.id=t.report_id
        AND r.citizen_user_id=t.citizen_id
      WHERE m.id=n.report_message_id AND m.sender_kind='ADMIN'
        AND t.citizen_id=NEW.citizen_id AND r.citizen_user_id=NEW.citizen_id
      FOR SHARE OF r;
  ELSIF n.help_request_id IS NOT NULL THEN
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

CREATE FUNCTION public.capture_citizen_report_admin_reply_update()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
DECLARE recipient UUID;
BEGIN
  IF current_database()<>'police_app_rebuild_012_test'
    OR TG_OP<>'INSERT' OR TG_TABLE_SCHEMA<>'public'
    OR TG_TABLE_NAME<>'citizen_report_thread_messages'
    OR NEW.sender_kind IS DISTINCT FROM 'ADMIN' THEN
    RAISE EXCEPTION 'Reply inbox capture requires a new administrator source message.';
  END IF;
  SELECT t.citizen_id INTO recipient
    FROM public.citizen_report_threads t
    JOIN public.citizen_reports r ON r.id=t.report_id AND r.citizen_user_id=t.citizen_id
    JOIN public.citizen_accounts a ON a.id=t.citizen_id AND a.active=TRUE
    JOIN public.officers o ON o.id=NEW.sender_officer_id AND o.role='ADMIN'
    WHERE t.id=NEW.thread_id;
  IF NOT FOUND OR recipient IS NULL THEN
    RAISE EXCEPTION 'Current administrator reply recipient could not be confirmed.';
  END IF;
  INSERT INTO public.citizen_update_events
    (citizen_id,kind,report_message_id,previous_status,recorded_status)
    VALUES(recipient,'REPORT_ADMIN_REPLY',NEW.id,NULL,'ADMIN_REPLY_RECORDED');
  RETURN NEW;
END
$function$;

CREATE TRIGGER citizen_up_report_admin_reply
  AFTER INSERT ON public.citizen_report_thread_messages
  FOR EACH ROW WHEN (NEW.sender_kind='ADMIN')
  EXECUTE FUNCTION public.capture_citizen_report_admin_reply_update();

COMMENT ON COLUMN public.citizen_update_events.report_message_id IS
  'Metadata-only future ADMIN report-message source. Not message contents, officer identity, dispatch, read proof or report status. One update per new source INSERT; no historical backfill. Visibility/seen require current active owner and still-owned thread/report. Current sender role is checked on new sends, not retroactively on reading a retained reply.';

DO $no_backfill_guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.citizen_update_events WHERE report_message_id IS NOT NULL) THEN
    RAISE EXCEPTION 'Installation must not create/backfill reply inbox entries.';
  END IF;
END
$no_backfill_guard$;

COMMIT;

-- After APPROVED installation with writers stopped, expected:
-- police_app_rebuild_012_test; true; true; true; 0; 6; 6; 1; 5; 2.
-- No message text, account details, original references or seen values are returned.
SELECT current_database() AS database_name,
  EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='citizen_update_events'
      AND column_name='report_message_id' AND udt_name='int8'
      AND is_nullable='YES' AND column_default IS NULL) AS nullable_reply_source_added,
  EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.citizen_update_events'::regclass
      AND conname='citizen_update_report_message_fk' AND contype='f' AND convalidated)
      AS new_source_fk_validated,
  EXISTS (SELECT 1 FROM pg_index i JOIN pg_class r ON r.oid=i.indexrelid
    JOIN pg_namespace n ON n.oid=r.relnamespace
    WHERE n.nspname='public' AND r.relname='citizen_update_events_report_message_key'
      AND i.indrelid='public.citizen_update_events'::regclass
      AND i.indisunique AND i.indisvalid AND i.indisready)
      AS source_unique_index_created,
  (SELECT count(*) FROM public.citizen_update_events WHERE report_message_id IS NOT NULL)
      AS initial_reply_update_rows,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_update_events'::regclass,'public.citizen_update_seen'::regclass)
      AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
        'citizen_up_event_guard','citizen_up_events_no_mutation','citizen_up_events_no_truncate',
        'citizen_up_seen_guard','citizen_up_seen_no_mutation','citizen_up_seen_no_truncate'))
      AS preserved_inbox_guards,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_report_threads'::regclass,
      'public.citizen_report_thread_messages'::regclass)
      AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
        'citizen_report_thread_insert_guard','citizen_report_threads_no_mutation',
        'citizen_report_threads_no_truncate','citizen_report_thread_message_insert_guard',
        'citizen_report_thread_messages_no_mutation','citizen_report_thread_messages_no_truncate'))
      AS preserved_message_guards,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid='public.citizen_report_thread_messages'::regclass
      AND NOT tgisinternal AND tgenabled='O' AND tgname='citizen_up_report_admin_reply')
      AS enabled_reply_capture,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.help_requests'::regclass,'public.help_request_dispatch'::regclass,
      'public.citizen_report_status_events'::regclass,'public.citation_review_events'::regclass)
      AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
        'citizen_up_help_insert','citizen_up_help_status','citizen_up_dispatch',
        'citizen_up_report','citizen_up_review')) AS preserved_original_captures,
  (SELECT count(*) FROM pg_constraint
    WHERE conrelid='public.citizen_update_events'::regclass AND contype='c' AND convalidated
      AND conname IN ('citizen_update_events_kind_check','citizen_update_source_shape'))
      AS validated_kind_and_source_checks;
