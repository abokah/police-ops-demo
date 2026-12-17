-- 023-citizen-profile-updates-and-receipts.sql
-- DRAFT ONLY. NOT EXECUTED. EXPLICIT APPROVAL REQUIRED.
-- ISOLATED TEST DATABASE ONLY: police_app_rebuild_012_test.
-- Stop backend and other writers before APPROVED installation. Execute once only.
-- Pair with the coordinated profile backend/mobile bundle before runtime tests.
--
-- FIRST ACCOUNT SELF-SERVICE BUNDLE: live profile + reviewed display-name changes.
-- NOT registration, email editing/verification, identity verification, password
-- changing/reset, token rotation/revocation, account deletion or account activation.
-- Current login and requireCitizenAuth are preserved; no JWT claims, secrets,
-- algorithms, issuer, audience, expiry or existing credential bytes change here.
-- The supplied auth checks active accounts but has no credential-version claim.
-- A future password feature requires a separate reviewed revocation/recovery design.
--
-- PROPOSED DATABASE CHANGES:
-- 1. Add citizen_accounts.profile_version INTEGER NOT NULL DEFAULT 1, bounded to
--    1..2147483646. Existing accounts receive this NEW field's initial value only.
--    Existing display_name, email, password_hash, active, created_at, updated_at
--    values are not edited by installation. This field is NOT an auth version.
-- 2. Create an EMPTY citizen_profile_change_receipts table with one FK to accounts.
-- 3. Install one account UPDATE guard plus three receipt-table guards (4 total).
--    Effective display-name changes advance profile_version and updated_at. An
--    unchanged name does not advance either; unrelated account updates retain the
--    existing behavior, provided they do not attempt to assign profile_version.
-- 4. No example edits, test accounts, historical receipts or inbox updates seeded.
--    Existing payment/help/report/review/photo/export data and journals stay intact.
-- 5. Ordinary receipt UPDATE/DELETE/TRUNCATE is rejected; there is no receipt delete
--    or retention-cleanup feature. Referenced accounts cannot be deleted while
--    retained receipts exist. Database owners can disable/drop guards: NOT a
--    tamper-proof audit or an independent history of every administrative change.
--
-- FOLLOWING APPLICATION BUNDLE CONTRACT (NOT IMPLEMENTED BY THIS SQL):
-- A. All routes require verified citizen identity and CURRENT active-account check.
--    Derive actor from middleware, not body/profile ID. Isolate to the named DB.
-- B. Live GET returns only current account ID/email/display name/profile version
--    and explicit server TIMESTAMPTZ metadata. Email shown is NOT verified identity.
--    Do not return password hashes, tokens or another account's row.
-- C. Strict profile-change body: commandId UUID, expectedVersion positive bounded
--    INTEGER, displayName trimmed 2..100 characters. Reject email/password/actor/
--    active/profile_version fields and all unknown properties.
-- D. Retain exact reviewed command ID + expectedVersion + requested name BEFORE
--    sending, scoped to actor/API. Never log those envelopes, tokens or passwords.
--    Do not automatically retry, rebase, change reference or clear saved state.
-- E. Use ONE explicit READ COMMITTED transaction, bounded timeouts, and account
--    FOR UPDATE FIRST. Recheck active. Look for owner+command receipt BEFORE
--    comparing the current version. An exact replay returns the original receipt,
--    even after later changes. Changed expected version/name under the same command
--    is a conflict, never a new edit. No HTTP mutation is supplied by this migration.
-- F. For a new command, reject stale expectedVersion. If name actually differs,
--    UPDATE ONLY display_name on that locked account; the trigger owns version/time.
--    Then INSERT the receipt using resulting version/time directly from the account
--    row in SQL, not a JavaScript Date round-trip that can lose microseconds.
--    If unchanged, record UNCHANGED receipt without updating the account row.
--    Account update + receipt must commit/rollback together in that same transaction.
-- G. Recover by original owner+command after reauthorization. Missing receipt does
--    NOT prove another in-flight request cannot commit. Retain the exact envelope;
--    no fallback new command, implicit repeat edit, rebase or storage clearing.
-- H. Live profile and original receipt are different: original names/versions/times
--    in receipts must not be rewritten to match subsequent profile edits. UI must
--    label original outcome versus current profile. Paginate receipt history.
-- I. Preserve token/session bytes and all existing journals. Do NOT call the login
--    session writer to silently replace cached profile data: it could race another
--    login/session switch. The new screen reads the live authorized profile. Cached
--    sign-in label can remain old until a normal future login; say so explicitly.
-- J. Hide protected profile/forms/receipt data on blur/background/identity change;
--    revalidate online before display and before any confirmed write. Display-name
--    editing is not identity verification and grants no new permissions.
-- K. New timestamps are TIMESTAMPTZ server metadata. Format as explicit UTC with
--    full microseconds only from their actual type; never reinterpret legacy times
--    on other tables. Updated_at here remains account metadata, not a password-
--    revocation cutoff, claim of verified identity or tamper-proof clock.
-- L. Functions SECURITY INVOKER. No RLS/role privileges are granted or changed.
--    Trusted API/database-role boundaries remain mandatory. Receipt guard checks
--    current data consistency, not JWT authentication or cryptographic causality.
-- M. No actual profile edit, password change, logout or credential test is approved
--    by approving installation. Ask separately for named saved profile test actions.
--
-- PostgreSQL 18 references:
-- https://www.postgresql.org/docs/18/sql-altertable.html
-- https://www.postgresql.org/docs/18/trigger-definition.html

BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';

DO $database_guard$
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Migration 023 requires police_app_rebuild_012_test.';
  END IF;
  IF to_regclass('public.citizen_accounts') IS NULL THEN
    RAISE EXCEPTION 'Required citizen account table is unavailable.';
  END IF;
END
$database_guard$;

LOCK TABLE public.citizen_accounts IN ACCESS EXCLUSIVE MODE;

DO $schema_guard$
DECLARE expected RECORD; object_name TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class
    WHERE oid='public.citizen_accounts'::regclass AND relkind='r') THEN
    RAISE EXCEPTION 'Expected ordinary citizen account table; review before installation.';
  END IF;
  FOR expected IN
    SELECT * FROM (VALUES
      ('id','uuid','NO'),('email','text','NO'),('display_name','text','NO'),
      ('password_hash','text','NO'),('active','bool','NO'),
      ('created_at','timestamptz','NO'),('updated_at','timestamptz','NO')
    ) AS required(column_name,udt_name,is_nullable)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema='public' AND c.table_name='citizen_accounts'
        AND c.column_name=expected.column_name AND c.udt_name=expected.udt_name
        AND c.is_nullable=expected.is_nullable) THEN
      RAISE EXCEPTION 'Citizen account schema differs: %.',expected.column_name;
    END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.citizen_accounts'::regclass AND contype='p'
      AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Expected citizen account id key is unavailable.';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='citizen_accounts'
      AND column_name='profile_version')
    OR EXISTS (SELECT 1 FROM pg_constraint
      WHERE conrelid='public.citizen_accounts'::regclass
        AND conname='citizen_accounts_profile_version_bounds') THEN
    RAISE EXCEPTION 'Profile version already exists. Inspect; do not rerun.';
  END IF;
  -- No unreviewed coexistence/order with an account trigger is silently assumed.
  IF EXISTS (SELECT 1 FROM pg_trigger
    WHERE tgrelid='public.citizen_accounts'::regclass AND NOT tgisinternal) THEN
    RAISE EXCEPTION 'Existing account triggers require review; do not replace or disable them.';
  END IF;
  FOREACH object_name IN ARRAY ARRAY[
    'citizen_profile_change_receipts','citizen_profile_change_receipts_pkey',
    'citizen_profile_change_receipts_history_idx'
  ] LOOP
    IF to_regclass('public.' || object_name) IS NOT NULL THEN
      RAISE EXCEPTION 'Profile object % already exists. Inspect; do not rerun.',object_name;
    END IF;
  END LOOP;
  FOREACH object_name IN ARRAY ARRAY[
    'guard_citizen_profile_version','guard_citizen_profile_receipt_insert',
    'reject_citizen_profile_receipt_mutation'
  ] LOOP
    IF to_regprocedure('public.' || object_name || '()') IS NOT NULL THEN
      RAISE EXCEPTION 'Profile function % already exists. Inspect; do not overwrite.',object_name;
    END IF;
  END LOOP;
END
$schema_guard$;

ALTER TABLE public.citizen_accounts
  ADD COLUMN profile_version INTEGER NOT NULL DEFAULT 1,
  ADD CONSTRAINT citizen_accounts_profile_version_bounds
    CHECK (profile_version BETWEEN 1 AND 2147483646);

CREATE TABLE public.citizen_profile_change_receipts (
  citizen_id UUID NOT NULL
    REFERENCES public.citizen_accounts(id) ON DELETE RESTRICT,
  command_id UUID NOT NULL,
  expected_version INTEGER NOT NULL
    CHECK (expected_version BETWEEN 1 AND 2147483646),
  requested_display_name TEXT NOT NULL
    CHECK (requested_display_name=btrim(requested_display_name)
      AND char_length(requested_display_name) BETWEEN 2 AND 100),
  resulting_version INTEGER NOT NULL
    CHECK (resulting_version BETWEEN 1 AND 2147483646),
  outcome TEXT NOT NULL CHECK (outcome IN ('UPDATED','UNCHANGED')),
  profile_updated_at TIMESTAMPTZ NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (citizen_id,command_id),
  CONSTRAINT citizen_profile_receipt_version_shape CHECK (
    (outcome='UPDATED' AND resulting_version=expected_version+1)
    OR (outcome='UNCHANGED' AND resulting_version=expected_version)
  )
);
CREATE INDEX citizen_profile_change_receipts_history_idx
  ON public.citizen_profile_change_receipts(citizen_id,recorded_at DESC,command_id DESC);

CREATE FUNCTION public.guard_citizen_profile_version()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
BEGIN
  IF NEW.profile_version IS DISTINCT FROM OLD.profile_version THEN
    RAISE EXCEPTION 'Profile version is server-managed; do not assign it directly.';
  END IF;
  IF NEW.display_name IS DISTINCT FROM OLD.display_name THEN
    IF NEW.display_name IS NULL OR NEW.display_name<>btrim(NEW.display_name)
       OR char_length(NEW.display_name) NOT BETWEEN 2 AND 100 THEN
      RAISE EXCEPTION 'A trimmed display name of 2 to 100 characters is required.';
    END IF;
    IF OLD.profile_version>=2147483646 OR NOT isfinite(OLD.updated_at) THEN
      RAISE EXCEPTION 'Profile version/time requires administrative review; no automatic reset.';
    END IF;
    NEW.profile_version:=OLD.profile_version+1;
    -- Server metadata only. Ensure a strictly later stored timestamp even if the
    -- server clock moves backwards; never use it as a credential revocation claim.
    NEW.updated_at:=GREATEST(clock_timestamp(),OLD.updated_at+INTERVAL '1 microsecond');
  END IF;
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.guard_citizen_profile_receipt_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
DECLARE profile_name TEXT; profile_version INTEGER; profile_time TIMESTAMPTZ;
BEGIN
  IF current_database()<>'police_app_rebuild_012_test'
     OR current_setting('transaction_isolation')<>'read committed' THEN
    RAISE EXCEPTION 'Profile receipt requires isolated READ COMMITTED scope.';
  END IF;
  SELECT a.display_name,a.profile_version,a.updated_at
    INTO profile_name,profile_version,profile_time
    FROM public.citizen_accounts a
    WHERE a.id=NEW.citizen_id AND a.active=TRUE FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Current active citizen access is required for a profile receipt.';
  END IF;
  IF NEW.requested_display_name IS DISTINCT FROM profile_name
     OR NEW.resulting_version IS DISTINCT FROM profile_version
     OR NEW.profile_updated_at IS DISTINCT FROM profile_time THEN
    RAISE EXCEPTION 'Profile receipt differs from the current locked account result.';
  END IF;
  NEW.recorded_at:=clock_timestamp();
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.reject_citizen_profile_receipt_mutation()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog,public
AS $function$
BEGIN
  RAISE EXCEPTION 'Profile change receipts cannot be updated, deleted or truncated through ordinary writes.';
END
$function$;

CREATE TRIGGER citizen_profile_version_guard
  BEFORE UPDATE ON public.citizen_accounts
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_profile_version();
CREATE TRIGGER citizen_profile_receipt_insert_guard
  BEFORE INSERT ON public.citizen_profile_change_receipts
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_profile_receipt_insert();
CREATE TRIGGER citizen_profile_receipts_no_mutation
  BEFORE UPDATE OR DELETE ON public.citizen_profile_change_receipts
  FOR EACH ROW EXECUTE FUNCTION public.reject_citizen_profile_receipt_mutation();
CREATE TRIGGER citizen_profile_receipts_no_truncate
  BEFORE TRUNCATE ON public.citizen_profile_change_receipts
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citizen_profile_receipt_mutation();

COMMENT ON COLUMN public.citizen_accounts.profile_version IS
  'Display-name concurrency version, initialized at 1. Trigger advances on an effective display-name change only. NOT a JWT/session/credential version or identity-verification marker. Existing cached sign-in profiles may retain an older label until normal login.';
COMMENT ON TABLE public.citizen_profile_change_receipts IS
  'Owner-bound original reviewed display-name command outcomes. API MUST reauthorize current active citizen on reads/recovery, lock that account first, compare original envelope before current-version checks, and commit profile change+receipt together. No identity verification, password/email/activation changes or token rotation. Ordinary mutation guards are not proof against a database owner. Table/guard does not authenticate an HTTP request.';
COMMENT ON COLUMN public.citizen_profile_change_receipts.profile_updated_at IS
  'Exact account TIMESTAMPTZ copied directly in SQL at command completion. Original receipt snapshot, not necessarily current account time after later edits. Do not lose microseconds through a JS Date round-trip.';
COMMENT ON COLUMN public.citizen_profile_change_receipts.requested_display_name IS
  'Private, canonical reviewed request content; not a verified legal name. No logging or cross-account disclosure. Same owner+command with different name or expected version is a conflict, not an edit.';
COMMENT ON COLUMN public.citizen_profile_change_receipts.recorded_at IS
  'Server command recording time, not proof of verified identity or an independent tamper-proof clock.';

DO $initial_state_guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.citizen_profile_change_receipts)
     OR EXISTS (SELECT 1 FROM public.citizen_accounts WHERE profile_version<>1) THEN
    RAISE EXCEPTION 'Expected empty receipts and initial profile versions at installation.';
  END IF;
END
$initial_state_guard$;

COMMIT;

-- After APPROVED first installation with writers stopped, expected:
-- police_app_rebuild_012_test; true; true; 0; 1; 4; true.
SELECT current_database() AS database_name,
  EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='citizen_accounts'
      AND column_name='profile_version' AND udt_name='int4' AND is_nullable='NO')
      AS profile_version_added,
  to_regclass('public.citizen_profile_change_receipts') IS NOT NULL AS profile_receipts_created,
  (SELECT count(*) FROM public.citizen_profile_change_receipts) AS initial_receipt_rows,
  (SELECT count(*) FROM pg_constraint
    WHERE conrelid='public.citizen_profile_change_receipts'::regclass
      AND contype='f' AND convalidated) AS validated_new_foreign_keys,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_accounts'::regclass,
                     'public.citizen_profile_change_receipts'::regclass)
      AND tgname IN ('citizen_profile_version_guard','citizen_profile_receipt_insert_guard',
        'citizen_profile_receipts_no_mutation','citizen_profile_receipts_no_truncate')
      AND NOT tgisinternal AND tgenabled='O') AS enabled_profile_triggers,
  NOT EXISTS (SELECT 1 FROM public.citizen_accounts WHERE profile_version<>1)
    AS accounts_initialized_at_version_one;
