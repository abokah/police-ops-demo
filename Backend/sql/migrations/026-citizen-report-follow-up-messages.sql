-- 026-citizen-report-follow-up-messages.sql
-- DRAFT ONLY. NOT EXECUTED. EXPLICIT APPROVAL REQUIRED.
-- ISOLATED DATABASE ONLY: police_app_rebuild_012_test.
-- Stop backend and other writers before APPROVED coordinated installation.
-- Execute ONCE only. No IF NOT EXISTS, replacement, seed, backfill or test.
-- Pair with a separately reviewed backend/mobile bundle before runtime use.
--
-- PURPOSE AND APPROVAL SCOPE:
-- * Private, asynchronous report follow-up messages and ADMIN replies.
--   NOT live/emergency chat, dispatch, guaranteed monitoring, legal advice,
--   verified identity, official decisions, end-to-end encryption or production readiness.
-- * Existing backup_request_messages is officer backup traffic. It is NOT reused,
--   exposed, migrated, altered or interpreted as citizen conversation history.
-- * One immutable thread per retained report, bound to its citizen at creation.
--   Only that current active citizen can start it by sending its first message.
--   A current database ADMIN can reply only after that first citizen message.
--   Other officers receive no access merely by possessing an officer JWT/UUID.
--   officers has NO active column; authorization rechecks its current role='ADMIN'.
-- * Reads and writes require the thread owner to remain the report's current owner
--   and an active citizen account. ADMIN access follows the same owner/account
--   condition. Deactivation/ownership change suspends access; no inherited thread,
--   ownership rewrite, bypass, reactivation or new replacement thread is provided.
-- * Messaging may be used at ANY current report status. No status vocabulary is
--   invented from the unconstrained source text column. A message never reopens,
--   closes, changes priority, assigns, dispatches or promises review of a report.
-- * Plain citizen-visible text only: 1..2000 characters, <=8000 UTF-8 bytes after
--   canonicalization. No attachments, HTML/markdown rendering, private staff notes,
--   message edits/deletes, unread counters, seen/read acknowledgements or typing state.
-- * Manual foreground refresh/pagination only; no push, SMS, email, closed-app
--   delivery, guaranteed staff response or new existing-inbox event integration.
--
-- DATABASE DELTA:
-- 1. Two EMPTY tables: citizen_report_threads and citizen_report_thread_messages.
-- 2. Six validated FKs. A deferred composite first-message FK requires a new thread
--    to retain its OWN starting CITIZEN message by commit. The API must insert both
--    in ONE transaction. No standalone empty-thread API.
-- 3. Three SECURITY INVOKER functions and six ordinary insert/mutation guards.
--    New thread/message rows reject ordinary UPDATE, DELETE and TRUNCATE.
--    Inserts recheck/lock current account/report and, for replies, current ADMIN.
-- 4. New identity/index objects only. Existing account, officer, report, receipt,
--    photo, inbox, review, payment, help, backup and registration rows are not edited.
--    The existing NOT VALID report-owner FK stays NOT VALID: no legacy repair or
--    ownership backfill. Source account/profile/security counters stay unchanged.
-- 5. No authentication implementation, JWT issuance, grant, RLS/privilege/role/logging
--    configuration change, fixture creation or saved message is performed by SQL.
--
-- COORDINATED APPLICATION CONTRACT -- NOT IMPLEMENTED BY THIS SQL:
-- A. Use the existing verified citizen/officer middleware and actor/backend binding.
--    Every citizen request must require the active CURRENT credentialVersion; recheck
--    it in protected SQL, not only an earlier middleware lookup. Every ADMIN operation
--    rechecks CURRENT officers.role='ADMIN', never only the token's cached role.
--    Actor/sender/owner/officer IDs, roles and recording times are NEVER body inputs.
--    These trigger checks are NOT HTTP authentication or proof of who knows a UUID.
-- B. Require the reviewed private HTTPS transport; preserve the loopback listener,
--    proxy trust scope, normal login and conditional session save/delete protections.
--    Do not add password/token exceptions or share credentials between actor roles.
-- C. Writes use explicit READ COMMITTED transactions and bounded lock/query timeouts.
--    Lock order: thread-owner account FOR UPDATE -> own officer FOR SHARE if ADMIN
--    -> still-owned report FOR SHARE -> existing thread FOR UPDATE. A discovery read
--    used to find owner/thread is not authorization; repeat predicates under locks.
--    Citizen path locks its middleware account before the report. ADMIN path finds
--    immutable thread owner then follows the SAME order. Recheck JWT version/role
--    and exact scope after waiting. No automatic deadlock/timeout/write retries.
-- D. Citizen first send: lock/check active account + version and its owned report;
--    recover an exact prior command if present; otherwise create a server-UUID
--    thread plus its starting message in ONE transaction. Later citizen sends use
--    that existing owned thread. ADMIN cannot create a thread or impersonate citizen.
--    Thread created_at and message recorded_at are server-assigned by the guards.
-- E. Strict send body: commandId UUID plus text only, targeting report/thread through
--    the reviewed route. Canonical text: convert CRLF/CR to LF, trim outer whitespace,
--    preserve internal text, reject unpaired surrogates/NUL and C0/DEL controls except
--    LF/TAB; apply code-point and UTF-8 byte limits BEFORE any write. No silent
--    truncation. UI previews exactly this canonical text before explicit send.
-- F. client_command_id is globally unique in this feature. AFTER current actor/scope
--    authorization, exact same command+actor kind/ID+report/thread+canonical text
--    returns the ORIGINAL stored message receipt; no new append or fresh timestamp.
--    Any mismatch is a generic conflict, never an overwrite or another actor's row.
--    Lookup/recovery must join current owner/report/account and current ADMIN where
--    applicable. A command/thread/message ID is not access and absence is not proof
--    that an earlier send cannot still commit. Expected unique collisions roll back
--    the entire transaction, including any newly attempted thread.
-- G. Persist the original reviewed command/envelope BEFORE dispatch, scoped to actor
--    kind+actor ID+backend+report/thread. Message text is PRIVATE content: use reviewed
--    feature-owned SecureStore chunking/verification, bounded retained history and a
--    serialized active pointer. Never store credentials there. No silent pruning,
--    cross-actor restoration, replacing uncertain heads or clearing unrelated data.
--    Clear transient form/display state on background/blur/identity/backend change;
--    this is not a secure memory-erasure guarantee or encrypted forensic storage.
-- H. No automatic POST replay. Following uncertainty, first read the original command
--    through current authenticated scope. Any separately reviewed explicit same-
--    reference retry must use the UNCHANGED retained envelope and exact-match server
--    behavior; never infer failure from a 404/timeout and generate a new command.
--    Retain confirmed originals; later messages cannot replace an earlier receipt.
--    Reserve subsequent commands only through an explicit retained-history flow.
-- I. Private paginated thread/messages/ADMIN queue endpoints return explicit safe
--    fields. Labels are 'Citizen'/'Administrator', NOT disclosed officer identities,
--    profiles, emails, tokens, hashes or internal notes. Role labels do not establish
--    legal authority or verified identity. Plain text is not auto-rendered as HTML,
--    markdown, an attachment or an executable/clickable payload.
-- J. Message IDs are BIGINT decimal STRINGS in API/mobile (never JS Number). Cursor
--    comparison stays in SQL, with deterministic tie-breakers for queue paging.
--    Identity allocation is not commit order or a gap-free sequence. A late commit
--    may require a fresh latest-page read; no complete/snapshot-delivery guarantee.
--    New times are TIMESTAMPTZ; render full server UTC text without JS microsecond
--    loss. Existing timestamp-without-zone fields stay uninterpreted/unchanged.
-- K. No per-row HTTP lookup before authorization, public discovery, cached-profile
--    authority, arbitrary officer access, missing-owner repair or message visibility
--    by matching names/email/report numbers. Ownership transfer/account deactivation
--    does NOT transfer old text or silently grant another account access.
-- L. Do not log message text, reviewed envelopes, credentials, request bodies or raw
--    database error DETAIL. Inspect PostgreSQL/proxy/crash logging too: constraint
--    errors can include private row values. This SQL changes no logging settings.
--    Do not use real personal/incident information in this prototype.
-- M. FK references restrict referenced-source deletion. Ordinary new-history mutation
--    guards do not defeat a database owner who disables triggers/changes schema.
--    No tamper-proof/legal audit, retention/erasure-policy compliance, end-to-end
--    encryption or production security claim. Existing authorized requests already
--    in flight cannot be retroactively cancelled by a later credential/role change.
-- N. Validate reviewed backend-role table/sequence privileges before startup; no
--    broad/untrusted GRANT workaround. Saved citizen/ADMIN message tests need
--    SEPARATE named approval and must use existing synthetic report references.
--
-- PostgreSQL 18 primary references:
-- https://www.postgresql.org/docs/18/ddl-constraints.html
-- https://www.postgresql.org/docs/18/sql-createtable.html
-- https://www.postgresql.org/docs/18/explicit-locking.html

BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';

DO $database_guard$
BEGIN
  IF current_database()<>'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Migration 026 requires police_app_rebuild_012_test.';
  END IF;
  IF to_regclass('public.citizen_accounts') IS NULL
    OR to_regclass('public.citizen_reports') IS NULL
    OR to_regclass('public.officers') IS NULL THEN
    RAISE EXCEPTION 'Required citizen/report/officer tables are unavailable.';
  END IF;
END
$database_guard$;

LOCK TABLE public.citizen_accounts,public.officers,public.citizen_reports
  IN SHARE ROW EXCLUSIVE MODE;

DO $preflight$
DECLARE expected RECORD; object_name TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_class
    WHERE oid IN ('public.citizen_accounts'::regclass,
      'public.citizen_reports'::regclass,'public.officers'::regclass)
      AND relkind<>'r') THEN
    RAISE EXCEPTION 'Expected ordinary source tables; inspect schema before installation.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
    ('citizen_accounts','id','uuid','NO'),
    ('citizen_accounts','email','text','NO'),
    ('citizen_accounts','password_hash','text','NO'),
    ('citizen_accounts','display_name','text','NO'),
    ('citizen_accounts','active','bool','NO'),
    ('citizen_accounts','created_at','timestamptz','NO'),
    ('citizen_accounts','updated_at','timestamptz','NO'),
    ('citizen_accounts','profile_version','int4','NO'),
    ('citizen_accounts','credential_version','int4','NO'),
    ('citizen_accounts','registration_reference','uuid','YES'),
    ('citizen_reports','id','uuid','NO'),
    ('citizen_reports','report_number','text','NO'),
    ('citizen_reports','citizen_user_id','uuid','YES'),
    ('citizen_reports','category','text','NO'),
    ('citizen_reports','description','text','NO'),
    ('citizen_reports','latitude','float8','YES'),
    ('citizen_reports','longitude','float8','YES'),
    ('citizen_reports','location_text','text','YES'),
    ('citizen_reports','status','text','NO'),
    ('citizen_reports','created_at','timestamp','NO'),
    ('citizen_reports','updated_at','timestamp','NO'),
    ('officers','id','uuid','NO'),
    ('officers','police_id','text','NO'),
    ('officers','password_hash','text','NO'),
    ('officers','role','text','NO'),
    ('officers','profile_version','int4','NO')
  ) AS required(table_name,column_name,udt_name,is_nullable)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema='public' AND c.table_name=expected.table_name
        AND c.column_name=expected.column_name AND c.udt_name=expected.udt_name
        AND c.is_nullable=expected.is_nullable) THEN
      RAISE EXCEPTION 'Source metadata differs for %.%; review, do not repair.',
        expected.table_name,expected.column_name;
    END IF;
  END LOOP;
  FOREACH object_name IN ARRAY ARRAY['citizen_accounts','citizen_reports','officers'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_constraint
      WHERE conrelid=to_regclass('public.'||object_name) AND contype='p'
        AND convalidated AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
      RAISE EXCEPTION 'Expected source primary key differs for %.',object_name;
    END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.citizen_reports'::regclass
      AND conname='citizen_reports_citizen_account_fkey' AND contype='f'
      AND NOT convalidated AND pg_get_constraintdef(oid)=
        'FOREIGN KEY (citizen_user_id) REFERENCES citizen_accounts(id) NOT VALID') THEN
    RAISE EXCEPTION 'Existing legacy ownership FK differs. Do not validate or replace it.';
  END IF;
  IF (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal
    AND tgrelid='public.citizen_accounts'::regclass)<>4
    OR (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal
      AND tgrelid='public.citizen_accounts'::regclass AND tgenabled='O'
      AND tgname IN ('citizen_credential_version_guard',
        'citizen_demo_registration_insert_guard','citizen_profile_version_guard',
        'citizen_registration_reference_update_guard'))<>4
    OR (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal
      AND tgrelid='public.citizen_reports'::regclass)<>2
    OR (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal
      AND tgrelid='public.citizen_reports'::regclass AND tgenabled='O'
      AND tgname IN ('citizen_report_capture_insert','citizen_report_capture_status'))<>2
    OR EXISTS (SELECT 1 FROM pg_trigger WHERE NOT tgisinternal
      AND tgrelid='public.officers'::regclass) THEN
    RAISE EXCEPTION 'Existing source guards differ from reviewed metadata. Stop for review.';
  END IF;
  FOREACH object_name IN ARRAY ARRAY[
    'citizen_report_threads','citizen_report_thread_messages',
    'citizen_report_thread_messages_id_seq',
    'citizen_report_threads_pkey','citizen_report_threads_report_key',
    'citizen_report_threads_owner_idx','citizen_report_thread_messages_pkey',
    'citizen_report_thread_messages_command_key',
    'citizen_report_thread_messages_starter_key',
    'citizen_report_thread_messages_cursor_idx',
    'citizen_report_thread_messages_citizen_idx',
    'citizen_report_thread_messages_officer_idx'
  ] LOOP
    IF to_regclass('public.'||object_name) IS NOT NULL THEN
      RAISE EXCEPTION 'Messaging object % already exists. Inspect; do not rerun/replace.',object_name;
    END IF;
  END LOOP;
  FOREACH object_name IN ARRAY ARRAY[
    'guard_citizen_report_thread_insert',
    'guard_citizen_report_thread_message_insert',
    'reject_citizen_report_thread_mutation'
  ] LOOP
    IF to_regprocedure('public.'||object_name||'()') IS NOT NULL THEN
      RAISE EXCEPTION 'Messaging function % already exists. Inspect; do not replace.',object_name;
    END IF;
  END LOOP;
END
$preflight$;

CREATE TABLE public.citizen_report_threads (
  id UUID NOT NULL,
  report_id UUID NOT NULL,
  citizen_id UUID NOT NULL,
  starter_command_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT citizen_report_threads_pkey PRIMARY KEY (id),
  CONSTRAINT citizen_report_threads_report_key UNIQUE (report_id),
  CONSTRAINT citizen_report_threads_report_fk FOREIGN KEY (report_id)
    REFERENCES public.citizen_reports(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT citizen_report_threads_citizen_fk FOREIGN KEY (citizen_id)
    REFERENCES public.citizen_accounts(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT citizen_report_threads_finite_time CHECK (isfinite(created_at))
);
CREATE INDEX citizen_report_threads_owner_idx
  ON public.citizen_report_threads(citizen_id,id);

CREATE TABLE public.citizen_report_thread_messages (
  id BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  thread_id UUID NOT NULL,
  client_command_id UUID NOT NULL,
  sender_kind TEXT NOT NULL,
  sender_citizen_id UUID,
  sender_officer_id UUID,
  message_text TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT citizen_report_thread_messages_pkey PRIMARY KEY (id),
  CONSTRAINT citizen_report_thread_messages_command_key UNIQUE (client_command_id),
  CONSTRAINT citizen_report_thread_messages_starter_key
    UNIQUE (thread_id,client_command_id,sender_citizen_id),
  CONSTRAINT citizen_report_thread_messages_thread_fk FOREIGN KEY (thread_id)
    REFERENCES public.citizen_report_threads(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT citizen_report_thread_messages_citizen_fk FOREIGN KEY (sender_citizen_id)
    REFERENCES public.citizen_accounts(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT citizen_report_thread_messages_officer_fk FOREIGN KEY (sender_officer_id)
    REFERENCES public.officers(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT citizen_report_thread_messages_sender_shape CHECK (
    (sender_kind='CITIZEN' AND sender_citizen_id IS NOT NULL AND sender_officer_id IS NULL)
    OR (sender_kind='ADMIN' AND sender_citizen_id IS NULL AND sender_officer_id IS NOT NULL)
  ),
  CONSTRAINT citizen_report_thread_messages_text_bounds CHECK (
    char_length(message_text) BETWEEN 1 AND 2000
    AND octet_length(message_text)<=8000
    AND message_text=btrim(message_text)
    AND message_text ~ '[^[:space:]]'
  ),
  CONSTRAINT citizen_report_thread_messages_finite_time CHECK (isfinite(recorded_at))
);

ALTER TABLE public.citizen_report_threads
  ADD CONSTRAINT citizen_report_threads_first_message_fk
  FOREIGN KEY (id,starter_command_id,citizen_id)
  REFERENCES public.citizen_report_thread_messages
    (thread_id,client_command_id,sender_citizen_id)
  ON UPDATE RESTRICT ON DELETE RESTRICT
  DEFERRABLE INITIALLY DEFERRED;

CREATE INDEX citizen_report_thread_messages_cursor_idx
  ON public.citizen_report_thread_messages(thread_id,id DESC);
CREATE INDEX citizen_report_thread_messages_citizen_idx
  ON public.citizen_report_thread_messages(sender_citizen_id)
  WHERE sender_citizen_id IS NOT NULL;
CREATE INDEX citizen_report_thread_messages_officer_idx
  ON public.citizen_report_thread_messages(sender_officer_id)
  WHERE sender_officer_id IS NOT NULL;

CREATE FUNCTION public.guard_citizen_report_thread_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public
AS $function$
BEGIN
  IF current_database()<>'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Report-message writes require the isolated prototype database.';
  END IF;
  PERFORM 1 FROM public.citizen_accounts a
    WHERE a.id=NEW.citizen_id AND a.active FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Current active thread owner could not be confirmed.';
  END IF;
  PERFORM 1 FROM public.citizen_reports r
    WHERE r.id=NEW.report_id AND r.citizen_user_id=NEW.citizen_id FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Current report ownership could not be confirmed.';
  END IF;
  NEW.created_at:=clock_timestamp();
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.guard_citizen_report_thread_message_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public
AS $function$
DECLARE discovered RECORD; locked_thread RECORD;
BEGIN
  IF current_database()<>'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Report-message writes require the isolated prototype database.';
  END IF;
  SELECT t.report_id,t.citizen_id,t.starter_command_id,t.created_at
    INTO discovered FROM public.citizen_report_threads t WHERE t.id=NEW.thread_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Retained report thread could not be confirmed.';
  END IF;
  PERFORM 1 FROM public.citizen_accounts a
    WHERE a.id=discovered.citizen_id AND a.active FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Current active thread owner could not be confirmed.';
  END IF;
  IF NEW.sender_kind='CITIZEN' THEN
    IF NEW.sender_citizen_id IS DISTINCT FROM discovered.citizen_id
      OR NEW.sender_officer_id IS NOT NULL THEN
      RAISE EXCEPTION 'Citizen message actor does not match the retained thread.';
    END IF;
  ELSIF NEW.sender_kind='ADMIN' THEN
    IF NEW.sender_citizen_id IS NOT NULL OR NEW.sender_officer_id IS NULL THEN
      RAISE EXCEPTION 'Administrator message actor shape is invalid.';
    END IF;
    PERFORM 1 FROM public.officers o
      WHERE o.id=NEW.sender_officer_id AND o.role='ADMIN' FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Current administrator role could not be confirmed.';
    END IF;
  ELSE
    RAISE EXCEPTION 'Message sender kind is invalid.';
  END IF;
  PERFORM 1 FROM public.citizen_reports r
    WHERE r.id=discovered.report_id AND r.citizen_user_id=discovered.citizen_id FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Current report ownership could not be confirmed.';
  END IF;
  SELECT t.report_id,t.citizen_id,t.starter_command_id,t.created_at
    INTO locked_thread FROM public.citizen_report_threads t
    WHERE t.id=NEW.thread_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Retained report thread changed before append.';
  END IF;
  IF locked_thread.report_id IS DISTINCT FROM discovered.report_id
    OR locked_thread.citizen_id IS DISTINCT FROM discovered.citizen_id
    OR locked_thread.starter_command_id IS DISTINCT FROM discovered.starter_command_id THEN
    RAISE EXCEPTION 'Retained report thread binding changed before append.';
  END IF;
  IF NEW.client_command_id=locked_thread.starter_command_id THEN
    IF NEW.sender_kind<>'CITIZEN'
      OR NEW.sender_citizen_id IS DISTINCT FROM locked_thread.citizen_id THEN
      RAISE EXCEPTION 'A report thread must start with its owner citizen message.';
    END IF;
  ELSIF NOT EXISTS (SELECT 1 FROM public.citizen_report_thread_messages m
    WHERE m.thread_id=NEW.thread_id
      AND m.client_command_id=locked_thread.starter_command_id
      AND m.sender_kind='CITIZEN' AND m.sender_citizen_id=locked_thread.citizen_id) THEN
    RAISE EXCEPTION 'The original citizen starting message must exist before another append.';
  END IF;
  NEW.recorded_at:=GREATEST(clock_timestamp(),locked_thread.created_at);
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.reject_citizen_report_thread_mutation()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public
AS $function$
BEGIN
  RAISE EXCEPTION 'Retained report-message history cannot be updated, deleted or truncated.';
END
$function$;

CREATE TRIGGER citizen_report_thread_insert_guard
  BEFORE INSERT ON public.citizen_report_threads
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_report_thread_insert();
CREATE TRIGGER citizen_report_threads_no_mutation
  BEFORE UPDATE OR DELETE ON public.citizen_report_threads
  FOR EACH ROW EXECUTE FUNCTION public.reject_citizen_report_thread_mutation();
CREATE TRIGGER citizen_report_threads_no_truncate
  BEFORE TRUNCATE ON public.citizen_report_threads
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citizen_report_thread_mutation();
CREATE TRIGGER citizen_report_thread_message_insert_guard
  BEFORE INSERT ON public.citizen_report_thread_messages
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_report_thread_message_insert();
CREATE TRIGGER citizen_report_thread_messages_no_mutation
  BEFORE UPDATE OR DELETE ON public.citizen_report_thread_messages
  FOR EACH ROW EXECUTE FUNCTION public.reject_citizen_report_thread_mutation();
CREATE TRIGGER citizen_report_thread_messages_no_truncate
  BEFORE TRUNCATE ON public.citizen_report_thread_messages
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citizen_report_thread_mutation();

COMMENT ON TABLE public.citizen_report_threads IS
  'Private asynchronous prototype thread; fixed original citizen/report binding. Current matching ownership plus active account required for access; current ADMIN required for staff operations. No transfer, verified identity, dispatch, guaranteed monitoring or standalone empty thread. First citizen message required at commit.';
COMMENT ON TABLE public.citizen_report_thread_messages IS
  'Citizen-visible plain text; original command/outcome retained append-only through ordinary writes. No attachments, edits, deletion, private staff notes, push or seen state. IDs are bigint decimal strings in APIs, not commit-order/gap-free proof. Not end-to-end encrypted or a tamper-proof/legal audit. Do not log message text or raw SQL errors.';

DO $empty_install_guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.citizen_report_threads)
    OR EXISTS (SELECT 1 FROM public.citizen_report_thread_messages) THEN
    RAISE EXCEPTION 'Migration must install EMPTY structures, not fixtures/backfill.';
  END IF;
END
$empty_install_guard$;

COMMIT;

-- After APPROVED installation with writers stopped, expected:
-- police_app_rebuild_012_test; true; true; 0; 0; 6; 6; 4; 2.
SELECT current_database() AS database_name,
  to_regclass('public.citizen_report_threads') IS NOT NULL AS threads_created,
  to_regclass('public.citizen_report_thread_messages') IS NOT NULL AS messages_created,
  (SELECT count(*) FROM public.citizen_report_threads) AS initial_thread_rows,
  (SELECT count(*) FROM public.citizen_report_thread_messages) AS initial_message_rows,
  (SELECT count(*) FROM pg_constraint
    WHERE conrelid IN ('public.citizen_report_threads'::regclass,
      'public.citizen_report_thread_messages'::regclass)
      AND contype='f' AND convalidated) AS validated_new_foreign_keys,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_report_threads'::regclass,
      'public.citizen_report_thread_messages'::regclass)
      AND NOT tgisinternal AND tgenabled='O') AS enabled_new_triggers,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid='public.citizen_accounts'::regclass
      AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
        'citizen_credential_version_guard','citizen_demo_registration_insert_guard',
        'citizen_profile_version_guard','citizen_registration_reference_update_guard'))
      AS preserved_account_triggers,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid='public.citizen_reports'::regclass
      AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
        'citizen_report_capture_insert','citizen_report_capture_status'))
      AS preserved_report_triggers;
