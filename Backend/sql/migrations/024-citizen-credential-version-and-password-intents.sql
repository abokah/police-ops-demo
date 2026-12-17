-- 024-citizen-credential-version-and-password-intents.sql
-- DRAFT ONLY. NOT EXECUTED. EXPLICIT APPROVAL REQUIRED.
-- ISOLATED TEST DATABASE ONLY: police_app_rebuild_012_test.
-- Stop backend and other writers before APPROVED installation. Execute once only.
-- Coordinate with the reviewed authentication/mobile bundle before restart/tests.
--
-- IMPORTANT AUTHENTICATION CHANGE IN THE FOLLOWING APPLICATION BUNDLE:
-- All newly issued CITIZEN JWTs will include credentialVersion. Middleware must
-- require it, verify the existing HS256/issuer/audience/expiry rules, and compare
-- it with the CURRENT active account's credential_version on EVERY request.
-- Previously issued citizen tokens without this claim will be rejected after
-- coordinated rollout. Every citizen must sign in normally again. Officer tokens
-- and officer restoration are unchanged. Existing pending work/receipts are NOT
-- deleted. No claim of retroactively cancelling requests already authorized/in flight.
-- SQL alone does NOT issue tokens, check JWTs or implement revocation middleware.
--
-- PROPOSED DATABASE SCOPE:
-- 1. Add citizen_accounts.credential_version INTEGER NOT NULL DEFAULT 1, bounded
--    1..2147483646. Installation initializes ONLY this new field; it does not edit
--    existing password_hash/email/active/display_name/profile_version/timestamps.
-- 2. Add one EMPTY metadata-only citizen_password_change_intents table. It contains
--    NO plaintext password, password copy, bcrypt hash, password fingerprint/HMAC,
--    token, private transport address or old credential snapshot.
-- 3. Five new triggers: one account security-version guard; four intent guards
--    (insert, transition, no delete, no truncate). Existing four profile guards,
--    profile version 3 test state, all original profile receipts and other data stay.
-- 4. Account security guard advances credential_version for an actual change of
--    password_hash, email or active. A display-name-only edit does NOT advance it.
--    Those security changes also advance account updated_at monotonically. They
--    do not assign profile_version. Other account updates retain existing behavior.
--    Direct assignment/reset of credential_version is rejected.
-- 5. One PREPARED intent per citizen. Preparation is a separately confirmed,
--    metadata-only action, with a server-assigned FIVE-MINUTE eligibility deadline.
--    An expired PREPARED intent must be explicitly settled/cancelled before a new
--    one can be prepared. No hidden expiry job or replacement reference.
-- 6. Terminal intent metadata acts as the original outcome record and is immutable
--    through ordinary writes. No deletes/truncation or silent history pruning.
--    Referenced accounts cannot be deleted while retained intents exist.
-- 7. No saved test, password change, login, logout, grant/status/payment/receipt/
--    profile/photo/export/journal change or example intent occurs in this migration.
--
-- STATE MEANINGS:
-- PREPARED: only metadata reserved. Does NOT mean a password change was sent/failed.
-- COMPLETED: API changed the password hash and closed this intent in ONE transaction;
--   resulting credential version = expected+1. Caller must sign in with the new
--   password to obtain a valid citizen token and inspect the original metadata.
-- CANCELLED: explicit user-confirmed closure under account lock, while credential
--   version still equals expected. Any later commit using that intent is rejected.
-- EXPIRED: explicit settlement under account lock AFTER its deadline, while version
--   still equals expected. Any later commit using that intent is rejected.
-- SUPERSEDED: explicit settlement after another security change advanced account
--   credential version beyond this intent's expected version. Not proof this intent
--   changed a password, and not a successful password-change receipt.
--
-- COORDINATED APPLICATION CONTRACT (NOT IMPLEMENTED BY THIS SQL):
-- A. Active verified citizen identity, current JWT credentialVersion and live
--    account version must match at each endpoint. Derive actor from middleware.
--    Password commit RECHECKS them inside its account lock, not only before waiting.
--    Private list/read/reconcile/cancel also reauthorize current active identity.
-- B. Lock order: account FOR UPDATE -> this intent FOR UPDATE, using READ COMMITTED
--    and bounded timeouts. Preparation repeats same actor+intentId+expected version
--    only as metadata recovery, not as a new expiry or refreshed ticket. A new
--    reference cannot bypass an existing PREPARED intent. No automatic retries.
-- C. Commit body: intentId, currentPassword, newPassword, matching confirmation;
--    expected version comes from the immutable intent. Validate strict fields and
--    bounded UTF-8 inputs. Verify current password and reject reuse of the current
--    password. Preserve existing stored hashes; no blanket rehash/migration.
--    For new passwords use a documented policy with no silent truncation: target
--    15..64 characters AND at most 72 UTF-8 bytes for existing bcrypt compatibility.
--    Never trim/normalize passwords, impose arbitrary composition rules, or assume
--    bcryptjs 2.4.3 has a newer helper such as truncates(). Use an explicit byte bound.
--    Password hashing/verification must have a measured, bounded workload and
--    authentication throttling. Demo process-local limits are NOT production-wide
--    protection. No production readiness/compliance/MFA/breach screening claim.
-- D. Save only intent ID/expected version/deadline/state locally. NEVER persist,
--    log, fingerprint or put current/new/confirmation passwords in a journal, URL,
--    receipt, file, analytics, source, SQL seed or request-body logging. Keep form
--    secrets transient and clear references on background/blur/identity change;
--    this is not a secure-memory-erasure guarantee. Inspect proxy/crash logging too.
-- E. While the locked intent is PREPARED, unexpired and at its expected credential
--    version, UPDATE ONLY password_hash; the account trigger advances security
--    version/time. Then set intent state COMPLETED in SAME transaction. Commit hash
--    and outcome together; roll both back on guard/storage/expiry/disconnect failure.
--    Backend must verify the current password itself; SQL cannot prove bcrypt or
--    HTTP actor authentication. Trigger version consistency is not that proof.
-- F. NEVER replay a password-changing POST, silently or under a new reference.
--    A terminal intent rejects another commit regardless of the supplied passwords.
--    Old token is invalid after success; do not add an old-token recovery exemption.
--    After response loss, sign in normally with the intended password, then read
--    this same owned intent. If authentication with the old password succeeds and
--    the intent is still PREPARED, that alone does NOT prove no request is in flight.
--    Explicitly cancel it or settle expiry under the SAME lock order. Never infer
--    a failed change from a missing response, temporary 401, client timer or GET.
-- G. A cancellation/reconcile POST is explicitly reviewed and metadata-only. Under
--    lock: return existing terminal metadata unchanged; otherwise current version
--    ahead -> SUPERSEDED, explicit cancel with matching version -> CANCELLED, or
--    elapsed server deadline -> EXPIRED. Otherwise remain PREPARED/unconfirmed.
--    These terminal states prevent a delayed commit from applying. They do NOT
--    change the password, counter, token, deadline or another intent themselves.
-- H. No replacement token automatically installed on password success. Normal
--    login after change issues a new versioned token; retained receipts/journals
--    remain keyed by actor/backend. Never clear all storage or rotate JWT_SECRET.
-- I. Login must capture a coherent active account/hash/version under bounded
--    locking/recheck; never sign a newer version based on an older verified hash.
--    Session restore and API 401 handling require atomic compare-and-delete/save
--    against the ORIGINAL session binding under the SAME storage serialization.
--    An older failure/success must not clear or overwrite a newer login. Check
--    backend binding, not just token string. Preserve officer behavior and unrelated
--    journals, photos, exports, queues and immutable original references.
-- J. Require HTTPS for real credential use. Installation grants NO exception for
--    sending passwords over the earlier HTTP LAN setup. Any disposable-credential,
--    isolated synthetic demonstration transport exception needs SEPARATE explicit
--    review/approval and must never be presented as encrypted/production-safe.
-- K. Email change, deactivation/reactivation triggers version advancement if another
--    authorized future process changes them; this bundle adds NO such controls.
--    Display names are not verified identity. No public registration, forgot-password
--    email/SMS, account deletion, MFA, official identity check or external IDP here.
-- L. SECURITY INVOKER functions; no RLS/role grants/security settings changed.
--    Database owner can bypass/drop guards; this is NOT tamper-proof evidence,
--    authentication by UUID, complete security-event history or a legal audit log.
-- M. Any password/intent/relogin/cancellation tests require separately approved
--    named actions using disposable demo credentials entered on-device only.
--
-- Primary references used for proposed application policy:
-- https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
-- https://github.com/dcodeIO/bcrypt.js
-- https://www.postgresql.org/docs/18/trigger-definition.html

BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='20s';

DO $database_guard$
BEGIN
  IF current_database()<>'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Migration 024 requires police_app_rebuild_012_test.';
  END IF;
  IF to_regclass('public.citizen_accounts') IS NULL
    OR to_regclass('public.citizen_profile_change_receipts') IS NULL THEN
    RAISE EXCEPTION 'Expected citizen account/profile migration is unavailable.';
  END IF;
END
$database_guard$;

LOCK TABLE public.citizen_accounts,public.citizen_profile_change_receipts
  IN ACCESS EXCLUSIVE MODE;

DO $schema_guard$
DECLARE expected RECORD; object_name TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_class
    WHERE oid IN ('public.citizen_accounts'::regclass,
      'public.citizen_profile_change_receipts'::regclass) AND relkind<>'r') THEN
    RAISE EXCEPTION 'Expected ordinary citizen account/profile tables.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
    ('id','uuid','NO'),('email','text','NO'),('display_name','text','NO'),
    ('password_hash','text','NO'),('active','bool','NO'),
    ('created_at','timestamptz','NO'),('updated_at','timestamptz','NO'),
    ('profile_version','int4','NO')
  ) AS required(column_name,udt_name,is_nullable)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema='public' AND c.table_name='citizen_accounts'
        AND c.column_name=expected.column_name AND c.udt_name=expected.udt_name
        AND c.is_nullable=expected.is_nullable) THEN
      RAISE EXCEPTION 'Credential prerequisite differs: %.',expected.column_name;
    END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.citizen_accounts'::regclass AND contype='p'
      AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Expected citizen account primary key unavailable.';
  END IF;
  IF (SELECT count(*) FROM pg_trigger
    WHERE tgrelid='public.citizen_accounts'::regclass AND NOT tgisinternal)<>1
    OR (SELECT count(*) FROM pg_trigger
      WHERE tgrelid IN ('public.citizen_accounts'::regclass,
        'public.citizen_profile_change_receipts'::regclass)
      AND tgname IN ('citizen_profile_version_guard','citizen_profile_receipt_insert_guard',
        'citizen_profile_receipts_no_mutation','citizen_profile_receipts_no_truncate')
      AND NOT tgisinternal AND tgenabled='O')<>4 THEN
    RAISE EXCEPTION 'Expected profile guards differ or additional account triggers need review.';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='citizen_accounts'
      AND column_name='credential_version') OR EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.citizen_accounts'::regclass
      AND conname='citizen_accounts_credential_version_bounds') THEN
    RAISE EXCEPTION 'Credential version already exists. Inspect; do not rerun.';
  END IF;
  FOREACH object_name IN ARRAY ARRAY[
    'citizen_password_change_intents','citizen_password_change_intents_pkey',
    'citizen_password_intents_one_prepared_key','citizen_password_intents_history_idx'
  ] LOOP
    IF to_regclass('public.' || object_name) IS NOT NULL THEN
      RAISE EXCEPTION 'Credential object % already exists. Inspect; do not rerun.',object_name;
    END IF;
  END LOOP;
  FOREACH object_name IN ARRAY ARRAY[
    'guard_citizen_credential_version','guard_citizen_password_intent_insert',
    'guard_citizen_password_intent_transition','reject_citizen_password_intent_removal'
  ] LOOP
    IF to_regprocedure('public.' || object_name || '()') IS NOT NULL THEN
      RAISE EXCEPTION 'Credential function % already exists. Inspect; do not replace.',object_name;
    END IF;
  END LOOP;
END
$schema_guard$;

ALTER TABLE public.citizen_accounts
  ADD COLUMN credential_version INTEGER NOT NULL DEFAULT 1,
  ADD CONSTRAINT citizen_accounts_credential_version_bounds
    CHECK (credential_version BETWEEN 1 AND 2147483646);

CREATE TABLE public.citizen_password_change_intents (
  citizen_id UUID NOT NULL REFERENCES public.citizen_accounts(id) ON DELETE RESTRICT,
  intent_id UUID NOT NULL,
  expected_credential_version INTEGER NOT NULL
    CHECK (expected_credential_version BETWEEN 1 AND 2147483645),
  state TEXT NOT NULL DEFAULT 'PREPARED'
    CHECK (state IN ('PREPARED','COMPLETED','CANCELLED','EXPIRED','SUPERSEDED')),
  prepared_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  expires_at TIMESTAMPTZ NOT NULL,
  settled_at TIMESTAMPTZ,
  resulting_credential_version INTEGER
    CHECK (resulting_credential_version BETWEEN 1 AND 2147483646),
  PRIMARY KEY (citizen_id,intent_id),
  CONSTRAINT citizen_password_intent_expiry_order CHECK (expires_at>prepared_at),
  CONSTRAINT citizen_password_intent_state_shape CHECK (
    (state='PREPARED' AND settled_at IS NULL AND resulting_credential_version IS NULL)
    OR
    (state='COMPLETED' AND settled_at IS NOT NULL AND settled_at>=prepared_at
      AND resulting_credential_version IS NOT NULL
      AND resulting_credential_version=expected_credential_version+1)
    OR
    (state IN ('CANCELLED','EXPIRED') AND settled_at IS NOT NULL AND settled_at>=prepared_at
      AND resulting_credential_version IS NOT NULL
      AND resulting_credential_version=expected_credential_version)
    OR
    (state='SUPERSEDED' AND settled_at IS NOT NULL AND settled_at>=prepared_at
      AND resulting_credential_version IS NOT NULL
      AND resulting_credential_version>expected_credential_version)
  )
);
CREATE UNIQUE INDEX citizen_password_intents_one_prepared_key
  ON public.citizen_password_change_intents(citizen_id) WHERE state='PREPARED';
CREATE INDEX citizen_password_intents_history_idx
  ON public.citizen_password_change_intents(citizen_id,prepared_at DESC,intent_id DESC);

CREATE FUNCTION public.guard_citizen_credential_version()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public
AS $function$
BEGIN
  IF NEW.credential_version IS DISTINCT FROM OLD.credential_version THEN
    RAISE EXCEPTION 'Credential version is server-managed; no direct assignment/reset.';
  END IF;
  IF NEW.password_hash IS DISTINCT FROM OLD.password_hash
     OR NEW.email IS DISTINCT FROM OLD.email OR NEW.active IS DISTINCT FROM OLD.active THEN
    IF current_database()<>'police_app_rebuild_012_test'
       OR OLD.credential_version>=2147483646 OR NOT isfinite(OLD.updated_at) THEN
      RAISE EXCEPTION 'Security change requires isolated version/time review; no reset.';
    END IF;
    NEW.credential_version:=OLD.credential_version+1;
    NEW.updated_at:=GREATEST(clock_timestamp(),OLD.updated_at+INTERVAL '1 microsecond');
  END IF;
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.guard_citizen_password_intent_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public
AS $function$
DECLARE current_version INTEGER; now_time TIMESTAMPTZ;
BEGIN
  IF current_database()<>'police_app_rebuild_012_test'
     OR current_setting('transaction_isolation')<>'read committed' THEN
    RAISE EXCEPTION 'Password intent requires isolated READ COMMITTED scope.';
  END IF;
  SELECT a.credential_version INTO current_version FROM public.citizen_accounts a
    WHERE a.id=NEW.citizen_id AND a.active=TRUE FOR UPDATE;
  IF NOT FOUND OR NEW.expected_credential_version IS DISTINCT FROM current_version THEN
    RAISE EXCEPTION 'Current active citizen security version required for preparation.';
  END IF;
  IF NEW.state IS DISTINCT FROM 'PREPARED' OR NEW.settled_at IS NOT NULL
     OR NEW.resulting_credential_version IS NOT NULL THEN
    RAISE EXCEPTION 'A new password intent must begin PREPARED, without an outcome.';
  END IF;
  now_time:=clock_timestamp();
  NEW.prepared_at:=now_time;
  NEW.expires_at:=now_time+INTERVAL '5 minutes';
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.guard_citizen_password_intent_transition()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public
AS $function$
DECLARE current_version INTEGER; now_time TIMESTAMPTZ;
BEGIN
  IF current_database()<>'police_app_rebuild_012_test'
     OR current_setting('transaction_isolation')<>'read committed' THEN
    RAISE EXCEPTION 'Password intent settlement requires isolated READ COMMITTED scope.';
  END IF;
  IF OLD.state<>'PREPARED' THEN
    RAISE EXCEPTION 'Terminal password intent metadata is immutable; never replay commit.';
  END IF;
  IF ROW(NEW.citizen_id,NEW.intent_id,NEW.expected_credential_version,
         NEW.prepared_at,NEW.expires_at)
     IS DISTINCT FROM ROW(OLD.citizen_id,OLD.intent_id,OLD.expected_credential_version,
                          OLD.prepared_at,OLD.expires_at)
     OR NEW.settled_at IS DISTINCT FROM OLD.settled_at
     OR NEW.resulting_credential_version IS DISTINCT FROM OLD.resulting_credential_version THEN
    RAISE EXCEPTION 'Original intent binding/expiry and server outcome fields cannot be assigned.';
  END IF;
  -- API must already hold this ACCOUNT lock before updating/locking the intent.
  -- Direct SQL that reverses that order can deadlock; it is not a supported API.
  SELECT a.credential_version INTO current_version FROM public.citizen_accounts a
    WHERE a.id=OLD.citizen_id AND a.active=TRUE FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Current active citizen access required for settlement.'; END IF;
  now_time:=clock_timestamp();
  IF NEW.state='COMPLETED' THEN
    IF current_version<>OLD.expected_credential_version+1 OR now_time>OLD.expires_at THEN
      RAISE EXCEPTION 'Completion requires the next credential version before the intent deadline.';
    END IF;
  ELSIF NEW.state='CANCELLED' THEN
    IF current_version<>OLD.expected_credential_version THEN
      RAISE EXCEPTION 'Changed security version requires superseded handling, not cancellation.';
    END IF;
  ELSIF NEW.state='EXPIRED' THEN
    IF current_version<>OLD.expected_credential_version OR now_time<OLD.expires_at THEN
      RAISE EXCEPTION 'Expiry requires unchanged expected version and elapsed server deadline.';
    END IF;
  ELSIF NEW.state='SUPERSEDED' THEN
    IF current_version<=OLD.expected_credential_version THEN
      RAISE EXCEPTION 'Superseded requires an advanced current credential version.';
    END IF;
  ELSE RAISE EXCEPTION 'Only explicit terminal password-intent outcomes are allowed.';
  END IF;
  NEW.resulting_credential_version:=current_version;
  NEW.settled_at:=GREATEST(now_time,OLD.prepared_at);
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.reject_citizen_password_intent_removal()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public
AS $function$
BEGIN
  RAISE EXCEPTION 'Retained password intent metadata cannot be deleted or truncated through ordinary writes.';
END
$function$;

CREATE TRIGGER citizen_credential_version_guard
  BEFORE UPDATE ON public.citizen_accounts
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_credential_version();
CREATE TRIGGER citizen_password_intent_insert_guard
  BEFORE INSERT ON public.citizen_password_change_intents
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_password_intent_insert();
CREATE TRIGGER citizen_password_intent_transition_guard
  BEFORE UPDATE ON public.citizen_password_change_intents
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_password_intent_transition();
CREATE TRIGGER citizen_password_intents_no_delete
  BEFORE DELETE ON public.citizen_password_change_intents
  FOR EACH ROW EXECUTE FUNCTION public.reject_citizen_password_intent_removal();
CREATE TRIGGER citizen_password_intents_no_truncate
  BEFORE TRUNCATE ON public.citizen_password_change_intents
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citizen_password_intent_removal();

COMMENT ON COLUMN public.citizen_accounts.credential_version IS
  'Security version initialized at 1; advances on actual password_hash, email or active changes, not display-name-only changes. NOT profile_version. Paired middleware must require/match JWT credentialVersion on current active account; SQL alone does not revoke tokens or authenticate callers. Legacy citizen JWTs will need normal re-login after coordinated rollout. Already-authorized in-flight operations are not retroactively cancelled.';
COMMENT ON TABLE public.citizen_password_change_intents IS
  'Metadata ONLY: no password, hash, credential fingerprint or token. One PREPARED intent per citizen with fixed server five-minute eligibility deadline. Explicit prepare/commit/cancel/settle APIs require current authenticated owner and account-first lock order. COMPLETED is consistent next-version outcome, not proof that SQL itself verified a password. No password POST replay. Recover after normal versioned re-login via same owner/reference. No direct deletion or terminal mutation; database owner can bypass guards.';
COMMENT ON COLUMN public.citizen_password_change_intents.expires_at IS
  'Server eligibility deadline, not a client timer, guaranteed delivery deadline or automatic expiry event. Expired PREPARED metadata remains until explicitly settled/cancelled under lock. It blocks another prepare; never silently refresh expiry or create a replacement.';
COMMENT ON COLUMN public.citizen_password_change_intents.state IS
  'PREPARED is not a failed commit. COMPLETED requires same-transaction password update by reviewed API; CANCELLED/EXPIRED/SUPERSEDED are terminal non-completion outcomes. Delayed commit against ANY terminal row is rejected. A missing response or successful old-password login alone does not establish failure.';
COMMENT ON COLUMN public.citizen_password_change_intents.resulting_credential_version IS
  'Server-filled terminal snapshot from locked account. Never filled from HTTP body and never overwritten after another security change. Does not expose the old/new password or replace current JWT/account-version checks.';
COMMENT ON COLUMN public.citizen_password_change_intents.settled_at IS
  'Server TIMESTAMPTZ outcome-recording time, not guarantee of legal notice, delivery, clock trust or retroactive cancellation. Preserve full microseconds; no JS Date round-trip on writes.';

DO $initial_state_guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.citizen_password_change_intents)
     OR EXISTS (SELECT 1 FROM public.citizen_accounts WHERE credential_version<>1) THEN
    RAISE EXCEPTION 'Expected empty password intents and initial credential versions.';
  END IF;
END
$initial_state_guard$;

COMMIT;

-- After APPROVED first install with writers stopped, expected:
-- police_app_rebuild_012_test; true; true; 0; 1; 5; 4; true.
SELECT current_database() AS database_name,
  EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='citizen_accounts'
      AND column_name='credential_version' AND udt_name='int4' AND is_nullable='NO')
      AS credential_version_added,
  to_regclass('public.citizen_password_change_intents') IS NOT NULL AS password_intents_created,
  (SELECT count(*) FROM public.citizen_password_change_intents) AS initial_intent_rows,
  (SELECT count(*) FROM pg_constraint
    WHERE conrelid='public.citizen_password_change_intents'::regclass
      AND contype='f' AND convalidated) AS validated_new_foreign_keys,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_accounts'::regclass,
      'public.citizen_password_change_intents'::regclass)
      AND tgname IN ('citizen_credential_version_guard','citizen_password_intent_insert_guard',
        'citizen_password_intent_transition_guard','citizen_password_intents_no_delete',
        'citizen_password_intents_no_truncate') AND NOT tgisinternal AND tgenabled='O')
      AS enabled_credential_triggers,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_accounts'::regclass,
      'public.citizen_profile_change_receipts'::regclass)
      AND tgname IN ('citizen_profile_version_guard','citizen_profile_receipt_insert_guard',
        'citizen_profile_receipts_no_mutation','citizen_profile_receipts_no_truncate')
      AND NOT tgisinternal AND tgenabled='O') AS preserved_profile_triggers,
  NOT EXISTS (SELECT 1 FROM public.citizen_accounts WHERE credential_version<>1)
    AS accounts_initialized_at_credential_version_one;
