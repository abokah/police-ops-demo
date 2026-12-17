-- 025-citizen-demo-registration-origin.sql
-- DRAFT ONLY. NOT EXECUTED. EXPLICIT APPROVAL REQUIRED.
-- ISOLATED DATABASE ONLY: police_app_rebuild_012_test.
-- Stop backend/other writers before an APPROVED coordinated installation.
-- Execute once only. No IF NOT EXISTS, replacement, reset, backfill or saved test.
--
-- PRIVATE-PROTOTYPE DEMONSTRATION SELF-REGISTRATION: proposed scope.
-- This migration does NOT implement registration endpoints or screens.
-- Application bundle must be reviewed, installed and compiled separately.
-- No production/public registration, email verification, government identity check,
-- recovery email/SMS, password reset, officer account, or automatic access grant.
--
-- DATABASE DELTA:
-- 1. Add nullable citizen_accounts.registration_reference UUID, WITHOUT a default.
--    Every existing account remains NULL; no origin/reference is invented for it.
-- 2. Add ONE unique partial index for non-NULL registration references.
--    Reuse the EXISTING citizen_accounts_email_unique index and normalized-email
--    constraint. Do not create/drop/replace any email index or existing constraint.
-- 3. Add TWO account triggers/functions: tagged inserts must start active at
--    profile_version=1 and credential_version=1 using a .test demonstration email;
--    UPDATE cannot assign, replace or clear the original registration_reference.
--    Existing untagged insertion behavior is not broadened or replaced.
-- 4. Existing password/display-name/version/time/active values are not updated.
--    Existing four profile and five credential/intent guards remain enabled.
--    Completed password intents and profile versions above 1 are VALID prerequisites:
--    do not require empty intents, reset versions, or rerun migrations 023/024.
-- 5. No new account, password, token, grant, receipt, inbox event, session, journal,
--    payment, help/report/photo/review/export mutation or test is performed here.
--
-- COORDINATED APPLICATION CONTRACT -- NOT IMPLEMENTED BY THIS SQL:
-- A. Private prototype only. Accept demonstration emails ending in .test only;
--    normalize email by trim+lowercase consistently with existing account checks.
--    Do not trim/normalize passwords. A display name/email is NOT verified identity.
--    New active CITIZEN account is an application login only, not permission to read
--    pre-existing citations, other users' records, or officer/admin surfaces.
-- B. HTTPS required on BOTH mobile and server, preserving the reviewed loopback
--    listener and private Serve proxy configuration. No HTTP bypass. No Funnel/public
--    publishing or tailnet policy change. Inspect crash/proxy/request logging.
-- C. Strict registration input: client-generated random registrationReference UUID,
--    email, trimmed displayName 2..100 characters, password and confirmation.
--    Reject all unknown fields, account IDs, role/active/version/grant assignments.
--    Use the reviewed existing bcrypt-compatible 15..64-character AND <=72-UTF-8-byte
--    policy, matching confirmation, no silent truncation, bounded hashing and
--    authentication/request throttling. Process-local limits are prototype limits,
--    not distributed protection or a production security/compliance claim.
-- D. On a genuinely new account: server generates account UUID; insert email/name,
--    ONLY the normal bcrypt password hash in existing password_hash, active=TRUE,
--    explicit server TIMESTAMPTZ creation/update values, initial versions 1 and the
--    retained registrationReference together in ONE bounded transaction.
--    Do not UPDATE/UPSERT/re-enable/rename/re-hash any existing account on collision.
--    Never compare a submitted registration password with an existing account hash
--    as an unauthenticated account-recovery shortcut.
-- E. Resolve expected unique collisions with INSERT ... ON CONFLICT DO NOTHING,
--    NOT DO UPDATE. For well-formed, accepted requests use the same generic response
--    shape/status for inserted versus existing/conflicting email/reference. Return
--    no account existence flag, account ID, name, hash, token or origin ownership.
--    Response text must say sign-in is required; never claim creation is confirmed
--    from that response alone. Review timing/rate behavior; no timing-proof claim.
-- F. Registration NEVER automatically signs in or replaces an existing session.
--    Use the ordinary versioned citizen login afterward. Do not install a token
--    from the registration response or weaken officer/citizen restoration/CAS guards.
-- G. Before first dispatch, save only backend binding + original opaque reference
--    and local phase, not email/name/password/confirmation/hash/credential fingerprint.
--    Mark dispatched durably BEFORE sending. Fail closed on storage errors. Clear
--    transient form secrets on blur/background; not a secure-memory-erasure claim.
--    Serialize local reference transitions. Never log credential-bearing bodies.
-- H. Never automatically replay registration POST or substitute a new reference
--    following uncertainty. Re-enter intended credentials ONLY in normal sign-in.
--    Authenticated origin read derives actor from current middleware identity and
--    checks active account/current credential version again in its SQL predicate.
--    It returns only that actor's own origin reference (or NULL) and safe metadata.
--    A matching reference proves association with THIS retained account after login,
--    not verified email/identity or an immutable historical profile snapshot.
-- I. Reference is NOT authentication. No unauthenticated lookup by email/reference
--    and no endpoint to attach a reference to an older account. A NULL/different
--    owned reference does not let this attempt claim, update or reset that account.
--    Missing response, failed login or a transient missing origin is not proof that
--    another in-flight creation cannot still commit. Retain uncertain original state;
--    no retry button, hidden expiry, replacement attempt or storage-clearing repair.
--    This MVP has no cancellation of an already-dispatched uncertain registration.
-- J. Confirmed origin can be retained as protected metadata for that actor/backend.
--    Any later separate registration needs an explicit new review and must preserve
--    original references. Pre-login recovery view must not reveal another actor's
--    saved personal information. Do not clear existing sessions/journals/exports.
-- K. Existing account/profile/password/inbox/payment/report/review/photo workflows
--    keep their current authorization, versions, immutable outcomes and URL scopes.
--    Normal login still requires credentialVersion and active-account validation.
--    New accounts receive NO citation grants and NO inherited data by email/name.
-- L. This is an origin marker on a retained account, NOT an append-only audit log,
--    legal registration certificate or account-deletion design. No DELETE/TRUNCATE
--    feature is added. Existing FK restrictions remain; database owners can bypass
--    guards. SECURITY INVOKER only; no RLS, role grants or privileges changed.
-- M. Installation approval does not approve any saved account-creation test. Ask
--    separately for one named .test fixture; passwords entered privately on-device.
--
-- PostgreSQL 18 reference (unique partial index / NULL behavior):
-- https://www.postgresql.org/docs/18/indexes-unique.html
-- https://www.postgresql.org/docs/18/ddl-constraints.html

BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';

DO $database_guard$
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Migration 025 requires police_app_rebuild_012_test.';
  END IF;
  IF to_regclass('public.citizen_accounts') IS NULL
    OR to_regclass('public.citizen_profile_change_receipts') IS NULL
    OR to_regclass('public.citizen_password_change_intents') IS NULL THEN
    RAISE EXCEPTION 'Expected account/profile/credential prerequisites are unavailable.';
  END IF;
END
$database_guard$;

LOCK TABLE public.citizen_accounts,
  public.citizen_profile_change_receipts,
  public.citizen_password_change_intents IN ACCESS EXCLUSIVE MODE;

DO $schema_guard$
DECLARE expected RECORD; object_name TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_class
    WHERE oid IN ('public.citizen_accounts'::regclass,
      'public.citizen_profile_change_receipts'::regclass,
      'public.citizen_password_change_intents'::regclass) AND relkind <> 'r') THEN
    RAISE EXCEPTION 'Expected ordinary account/profile/credential tables.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
    ('id','uuid','NO'),('email','text','NO'),('display_name','text','NO'),
    ('password_hash','text','NO'),('active','bool','NO'),
    ('created_at','timestamptz','NO'),('updated_at','timestamptz','NO'),
    ('profile_version','int4','NO'),('credential_version','int4','NO')
  ) AS required(column_name,udt_name,is_nullable)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema='public' AND c.table_name='citizen_accounts'
        AND c.column_name=expected.column_name AND c.udt_name=expected.udt_name
        AND c.is_nullable=expected.is_nullable) THEN
      RAISE EXCEPTION 'Registration prerequisite differs: %.',expected.column_name;
    END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.citizen_accounts'::regclass AND contype='p'
      AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Expected account primary key unavailable.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid='public.citizen_accounts'::regclass
      AND conname='citizen_accounts_email_normalized' AND contype='c'
      AND convalidated
      AND pg_get_constraintdef(oid)='CHECK ((email = lower(TRIM(BOTH FROM email))))') THEN
    RAISE EXCEPTION 'Expected normalized-email constraint differs; review, do not replace.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_index i
    JOIN pg_class c ON c.oid=i.indexrelid
    JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE i.indrelid='public.citizen_accounts'::regclass
      AND n.nspname='public' AND c.relname='citizen_accounts_email_unique'
      AND i.indisunique AND i.indisvalid AND i.indisready
      AND i.indpred IS NULL AND i.indexprs IS NULL
      AND pg_get_indexdef(i.indexrelid)=
        'CREATE UNIQUE INDEX citizen_accounts_email_unique ON public.citizen_accounts USING btree (email)') THEN
    RAISE EXCEPTION 'Expected valid unique email index differs; review, do not replace.';
  END IF;
  IF (SELECT count(*) FROM pg_trigger
    WHERE tgrelid='public.citizen_accounts'::regclass AND NOT tgisinternal) <> 2
    OR (SELECT count(*) FROM pg_trigger
      WHERE tgrelid IN ('public.citizen_accounts'::regclass,
        'public.citizen_profile_change_receipts'::regclass,
        'public.citizen_password_change_intents'::regclass)
        AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
          'citizen_profile_version_guard','citizen_profile_receipt_insert_guard',
          'citizen_profile_receipts_no_mutation','citizen_profile_receipts_no_truncate',
          'citizen_credential_version_guard','citizen_password_intent_insert_guard',
          'citizen_password_intent_transition_guard','citizen_password_intents_no_delete',
          'citizen_password_intents_no_truncate')) <> 9 THEN
    RAISE EXCEPTION 'Expected profile/credential guards differ; inspect before installation.';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='citizen_accounts'
      AND column_name='registration_reference') THEN
    RAISE EXCEPTION 'Registration origin already exists. Inspect; do not rerun.';
  END IF;
  IF to_regclass('public.citizen_accounts_registration_reference_unique') IS NOT NULL THEN
    RAISE EXCEPTION 'Registration index already exists. Inspect; do not replace.';
  END IF;
  FOREACH object_name IN ARRAY ARRAY[
    'guard_citizen_demo_registration_insert','guard_citizen_registration_reference_update'
  ] LOOP
    IF to_regprocedure('public.' || object_name || '()') IS NOT NULL THEN
      RAISE EXCEPTION 'Registration function % already exists. Inspect; do not replace.',object_name;
    END IF;
  END LOOP;
END
$schema_guard$;

ALTER TABLE public.citizen_accounts ADD COLUMN registration_reference UUID;

CREATE UNIQUE INDEX citizen_accounts_registration_reference_unique
  ON public.citizen_accounts (registration_reference)
  WHERE registration_reference IS NOT NULL;

CREATE FUNCTION public.guard_citizen_demo_registration_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public
AS $function$
BEGIN
  IF NEW.registration_reference IS NOT NULL THEN
    IF current_database()<>'police_app_rebuild_012_test' THEN
      RAISE EXCEPTION 'Demonstration registration requires the isolated database.';
    END IF;
    IF NEW.active IS DISTINCT FROM TRUE
      OR NEW.profile_version IS DISTINCT FROM 1
      OR NEW.credential_version IS DISTINCT FROM 1
      OR NEW.email IS NULL OR NEW.email NOT LIKE '%.test' THEN
      RAISE EXCEPTION 'Tagged demonstration registration requires .test email and initial active/version state.';
    END IF;
  END IF;
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.guard_citizen_registration_reference_update()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public
AS $function$
BEGIN
  IF NEW.registration_reference IS DISTINCT FROM OLD.registration_reference THEN
    RAISE EXCEPTION 'Original registration reference cannot be assigned, replaced or cleared by UPDATE.';
  END IF;
  RETURN NEW;
END
$function$;

CREATE TRIGGER citizen_demo_registration_insert_guard
  BEFORE INSERT ON public.citizen_accounts
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_demo_registration_insert();
CREATE TRIGGER citizen_registration_reference_update_guard
  BEFORE UPDATE ON public.citizen_accounts
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_registration_reference_update();

COMMENT ON COLUMN public.citizen_accounts.registration_reference IS
  'Private-prototype registration origin UUID; no default/backfill for earlier accounts. Set only at initial account insert and immutable through ordinary UPDATE. Not a credential, verified identity, email verification, grant, immutable historical profile receipt or append-only audit. Owned origin reads require current versioned citizen authentication. No unauthenticated origin lookup or existing-account claim/recovery by this reference.';

DO $initial_state_guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.citizen_accounts WHERE registration_reference IS NOT NULL) THEN
    RAISE EXCEPTION 'Installation must not tag an existing account or create a registration fixture.';
  END IF;
END
$initial_state_guard$;

COMMIT;

-- After APPROVED first installation with writers stopped, expected:
-- police_app_rebuild_012_test; true; true; 0; 2; 4; 5.
-- A diagnostic only: no account details, secrets, hashes or existing receipt values.
SELECT current_database() AS database_name,
  EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='citizen_accounts'
      AND column_name='registration_reference' AND udt_name='uuid'
      AND is_nullable='YES' AND column_default IS NULL) AS nullable_origin_added,
  to_regclass('public.citizen_accounts_registration_reference_unique') IS NOT NULL
    AS origin_index_created,
  (SELECT count(*) FROM public.citizen_accounts
    WHERE registration_reference IS NOT NULL) AS initial_tagged_accounts,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid='public.citizen_accounts'::regclass AND NOT tgisinternal
      AND tgenabled='O' AND tgname IN ('citizen_demo_registration_insert_guard',
        'citizen_registration_reference_update_guard')) AS enabled_registration_triggers,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_accounts'::regclass,
      'public.citizen_profile_change_receipts'::regclass)
      AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
        'citizen_profile_version_guard','citizen_profile_receipt_insert_guard',
        'citizen_profile_receipts_no_mutation','citizen_profile_receipts_no_truncate'))
      AS preserved_profile_triggers,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_accounts'::regclass,
      'public.citizen_password_change_intents'::regclass)
      AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
        'citizen_credential_version_guard','citizen_password_intent_insert_guard',
        'citizen_password_intent_transition_guard','citizen_password_intents_no_delete',
        'citizen_password_intents_no_truncate')) AS preserved_credential_triggers;
