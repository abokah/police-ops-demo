-- 020-citizen-report-private-photo-attachments.sql
-- DRAFT ONLY. NOT EXECUTED. EXPLICIT APPROVAL REQUIRED BEFORE INSTALLATION.
-- ISOLATED TEST DATABASE ONLY: police_app_rebuild_012_test.
-- Review this PROPOSED showcase policy, including the database-byte storage choice:
-- * JPEG/PNG only, <= 8 MiB each, <= 20 million pixels, <= 10000 pixels per side.
-- * At most THREE photos per report; add only while status is SUBMITTED.
-- * Bytes in a separate database table, committed with immutable metadata/reference
--   in ONE transaction. No server filesystem root or officer-evidence namespace.
-- * No update/delete/replace in this MVP. No original filename, device path, EXIF
--   extraction, verified camera-origin assertion, public URL or caption is stored.
--   Received image bytes MAY themselves contain EXIF/location/private metadata.
-- * Existing report rows/status/timestamps, receipt journals, status events,
--   officer evidence, help, backup and payment fixtures are NOT modified.
-- * No photo/test data, backfill, new account, extension or privilege is created.
--
-- The NEW tables below start empty. Bytes are database-private only to the extent
-- that existing database/backup access is protected; SQL is NOT HTTP authorization,
-- encryption at rest, malware scanning or an adversarial forensic evidence vault.
-- Database owners can disable/drop guards. No production retention/deletion policy,
-- moderation, object-store rollout or production scale claim is included here.
-- The 24 MiB maximum per report excludes database/index/backup overhead. This is a
-- bounded showcase storage choice, not a recommendation for a production photo store.
--
-- REQUIRED COORDINATED BACKEND/MOBILE WORK, NOT IMPLEMENTED BY THIS SQL:
-- 1. Current active citizen/report ownership BEFORE accepting/buffering upload bytes.
--    No officer token acceptance, owner supplied by body, ID-only access or static URL.
-- 2. Admission before bounded multipart parsing; reject excess files/fields/parts,
--    oversize streams, timeouts/aborts; limit native decode concurrency. Fully decode
--    JPEG/PNG and reject animation, invalid framing/dimensions and corrupt images.
--    SQL byte signatures/hash checks below do NOT replace actual image validation.
-- 3. Stage an app-managed copy with a fixed upload UUID, report ID, byte hash/length
--    and reviewed MIME envelope, bound to the server-identified citizen. Reverify
--    the staged bytes before every explicitly authorized upload. No automatic retry.
-- 4. In READ COMMITTED transaction: lock active citizen FIRST, report SECOND; check
--    existing (citizen_id,submission_id) BEFORE applying the fresh-upload status/count
--    gate. If parent/hash/length/type differ, reject reference reuse as conflict.
--    An exact completed replay may return the original immutable metadata after
--    current ownership/active checks, even if report is no longer SUBMITTED.
-- 5. For a fresh submission, server generates attachment ID and validated metadata,
--    then inserts metadata AND exact validated received bytes before COMMIT. Persist
--    response metadata only after commit confirmation; uncertain commit -> recover.
--    No client-provided dimensions/hash are trusted without server-byte validation.
-- 6. Recovery is owner-scoped and joins current report ownership plus BOTH tables;
--    no receipt means an attempt might still finish. Never replace its UUID or bytes.
--    Return only immutable explicitly selected attachment metadata, not raw database
--    rows. Binary bytes use a separate authenticated endpoint, not JSON metadata.
-- 7. Metadata/list/read/replay must recheck current active citizen/current ownership.
--    A final parent status blocks fresh additions, not authorized reads/exact replay.
--    Reverify bytes' length/hash/type before serving; private/no-store/nosniff response,
--    no public path, redirect, Express static mount or persistent unprotected viewer
--    cache. Auth header tokens must never appear in URLs, logs or uploaded fields.
-- 8. Hide/release viewer content on blur/background/session change. Keep unconfirmed
--    staged bytes/reference; never silently purge or present a new image as a retry.
--    Manage only this feature's confirmed staging data through explicit user action.
-- 9. Runtime guards require police_app_rebuild_012_test. Stop rather than weaken
--    access on a role/privilege failure. No real photos over the demonstration LAN.
--
-- Stop backend and database writers before approved installation; keep stopped until
-- the coordinated bundle is applied and both projects compile. Execute WHOLE file
-- once only. Existing names refuse; they are NOT permission to replace/re-run.
-- PostgreSQL 18 core sha256(bytea) is used; no pgcrypto extension is needed:
-- https://www.postgresql.org/docs/18/functions-binarystring.html

BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';

DO $scope_guard$
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Citizen photo migration requires police_app_rebuild_012_test.';
  END IF;
  IF to_regclass('public.citizen_accounts') IS NULL
     OR to_regclass('public.citizen_reports') IS NULL
     OR to_regclass('public.citizen_report_submissions') IS NULL
     OR to_regclass('public.citizen_report_status_events') IS NULL THEN
    RAISE EXCEPTION 'Reviewed citizen tables and migration 019 are required.';
  END IF;
  IF to_regprocedure('pg_catalog.sha256(bytea)') IS NULL THEN
    RAISE EXCEPTION 'Required PostgreSQL core SHA-256 function is unavailable. Do not install an extension as a workaround.';
  END IF;
END
$scope_guard$;

LOCK TABLE public.citizen_accounts, public.citizen_reports
  IN SHARE ROW EXCLUSIVE MODE;

DO $preflight$
DECLARE
  expected RECORD;
  object_name TEXT;
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_class WHERE oid IN (
      'public.citizen_accounts'::regclass, 'public.citizen_reports'::regclass,
      'public.citizen_report_submissions'::regclass,
      'public.citizen_report_status_events'::regclass
    ) AND relkind <> 'r'
  ) THEN
    RAISE EXCEPTION 'Expected ordinary reviewed citizen tables; schema review required.';
  END IF;
  FOR expected IN
    SELECT * FROM (VALUES
      ('citizen_accounts', 'id', 'uuid', 'NO'),
      ('citizen_accounts', 'active', 'bool', 'NO'),
      ('citizen_reports', 'id', 'uuid', 'NO'),
      ('citizen_reports', 'citizen_user_id', 'uuid', 'YES'),
      ('citizen_reports', 'status', 'text', 'NO'),
      ('citizen_reports', 'created_at', 'timestamp', 'NO'),
      ('citizen_reports', 'updated_at', 'timestamp', 'NO')
    ) AS required(table_name, column_name, udt_name, is_nullable)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema = 'public' AND c.table_name = expected.table_name
        AND c.column_name = expected.column_name AND c.udt_name = expected.udt_name
        AND c.is_nullable = expected.is_nullable
    ) THEN
      RAISE EXCEPTION 'Citizen schema differs from reviewed metadata: %.%.',
        expected.table_name, expected.column_name;
    END IF;
  END LOOP;

  IF (SELECT count(*) FROM pg_trigger
      WHERE tgrelid = 'public.citizen_reports'::regclass
        AND tgname IN ('citizen_report_capture_insert', 'citizen_report_capture_status')
        AND NOT tgisinternal AND tgenabled = 'O'
        AND tgfoid = to_regprocedure('public.capture_citizen_report_status_event()')) <> 2 THEN
    RAISE EXCEPTION 'Both enabled migration 019 report capture triggers are required.';
  END IF;

  FOREACH object_name IN ARRAY ARRAY[
    'citizen_report_attachments', 'citizen_report_attachment_bytes',
    'citizen_report_attachments_pkey', 'citizen_report_attachment_bytes_pkey',
    'citizen_report_attachment_reference_key', 'citizen_report_attachment_list_idx'
  ] LOOP
    IF to_regclass('public.' || object_name) IS NOT NULL THEN
      RAISE EXCEPTION 'Migration object % already exists. Inspect; do not rerun.', object_name;
    END IF;
  END LOOP;
  IF to_regprocedure('public.guard_citizen_report_attachment_insert()') IS NOT NULL
     OR to_regprocedure('public.guard_citizen_report_attachment_bytes_insert()') IS NOT NULL
     OR to_regprocedure('public.require_citizen_report_attachment_bytes()') IS NOT NULL
     OR to_regprocedure('public.reject_citizen_report_attachment_mutation()') IS NOT NULL THEN
    RAISE EXCEPTION 'Citizen attachment migration functions already exist. Inspect; do not replace.';
  END IF;
END
$preflight$;

CREATE TABLE public.citizen_report_attachments (
  id UUID PRIMARY KEY,
  report_id UUID NOT NULL REFERENCES public.citizen_reports(id) ON DELETE RESTRICT,
  citizen_id UUID NOT NULL REFERENCES public.citizen_accounts(id) ON DELETE RESTRICT,
  submission_id UUID NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png')),
  byte_length INTEGER NOT NULL CHECK (byte_length BETWEEN 1 AND 8388608),
  sha256_hex TEXT NOT NULL CHECK (sha256_hex ~ '^[0-9a-f]{64}$'),
  width INTEGER NOT NULL CHECK (width BETWEEN 1 AND 10000),
  height INTEGER NOT NULL CHECK (height BETWEEN 1 AND 10000),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  storage_contract TEXT NOT NULL DEFAULT 'CITIZEN_REPORT_DB_BYTES_V1'
    CHECK (storage_contract = 'CITIZEN_REPORT_DB_BYTES_V1'),
  CONSTRAINT citizen_report_attachment_reference_key UNIQUE (citizen_id, submission_id),
  CONSTRAINT citizen_report_attachment_pixel_limit CHECK (width::BIGINT * height::BIGINT <= 20000000)
);

-- Deliberately separate from metadata: never select this table in a JSON list.
CREATE TABLE public.citizen_report_attachment_bytes (
  attachment_id UUID PRIMARY KEY
    REFERENCES public.citizen_report_attachments(id) ON DELETE RESTRICT,
  content BYTEA NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 8388608)
);

CREATE INDEX citizen_report_attachment_list_idx
  ON public.citizen_report_attachments(report_id, recorded_at DESC, id DESC);

CREATE FUNCTION public.guard_citizen_report_attachment_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  current_status TEXT;
BEGIN
  -- Required order is active citizen -> parent report. Parent lock serializes
  -- fresh attachment inserts and prevents concurrent owner/status changes.
  PERFORM 1 FROM public.citizen_accounts
    WHERE id = NEW.citizen_id AND active = TRUE FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Current active citizen account required for photo submission.';
  END IF;
  SELECT status INTO current_status FROM public.citizen_reports
    WHERE id = NEW.report_id AND citizen_user_id = NEW.citizen_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Photo submission owner does not match its report.';
  END IF;
  IF current_status <> 'SUBMITTED' THEN
    RAISE EXCEPTION 'Fresh prototype photos can be added only while report status is SUBMITTED.';
  END IF;
  IF (SELECT count(*) FROM public.citizen_report_attachments
      WHERE report_id = NEW.report_id) >= 3 THEN
    RAISE EXCEPTION 'Prototype photo limit reached for this report.';
  END IF;
  NEW.recorded_at := clock_timestamp();
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.guard_citizen_report_attachment_bytes_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  expected public.citizen_report_attachments%ROWTYPE;
BEGIN
  SELECT * INTO expected FROM public.citizen_report_attachments
    WHERE id = NEW.attachment_id FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Photo metadata must be inserted before its bytes in the same transaction.';
  END IF;
  IF octet_length(NEW.content) <> expected.byte_length
     OR encode(sha256(NEW.content), 'hex') <> expected.sha256_hex THEN
    RAISE EXCEPTION 'Photo bytes do not match the recorded length and digest.';
  END IF;
  IF (expected.mime_type = 'image/png'
      AND substring(NEW.content FROM 1 FOR 8) <> decode('89504e470d0a1a0a', 'hex'))
     OR (expected.mime_type = 'image/jpeg'
      AND substring(NEW.content FROM 1 FOR 3) <> decode('ffd8ff', 'hex')) THEN
    RAISE EXCEPTION 'Photo bytes do not match the recorded image signature.';
  END IF;
  -- This confirms signature and byte integrity ONLY, not successful image decode.
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.require_citizen_report_attachment_bytes()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  -- Deferred until transaction end. Metadata cannot be committed without bytes.
  IF NOT EXISTS (SELECT 1 FROM public.citizen_report_attachment_bytes
      WHERE attachment_id = NEW.id) THEN
    RAISE EXCEPTION 'Photo metadata and verified bytes must commit together.';
  END IF;
  RETURN NEW;
END
$function$;

CREATE FUNCTION public.reject_citizen_report_attachment_mutation()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  RAISE EXCEPTION 'Recorded citizen photo metadata and bytes cannot be updated, deleted or truncated through ordinary writes.';
END
$function$;

CREATE TRIGGER citizen_report_attachment_insert_guard
  BEFORE INSERT ON public.citizen_report_attachments
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_report_attachment_insert();
CREATE TRIGGER citizen_report_attachment_bytes_insert_guard
  BEFORE INSERT ON public.citizen_report_attachment_bytes
  FOR EACH ROW EXECUTE FUNCTION public.guard_citizen_report_attachment_bytes_insert();
CREATE CONSTRAINT TRIGGER citizen_report_attachment_requires_bytes
  AFTER INSERT ON public.citizen_report_attachments
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION public.require_citizen_report_attachment_bytes();

CREATE TRIGGER citizen_report_attachments_no_mutation
  BEFORE UPDATE OR DELETE ON public.citizen_report_attachments
  FOR EACH ROW EXECUTE FUNCTION public.reject_citizen_report_attachment_mutation();
CREATE TRIGGER citizen_report_attachments_no_truncate
  BEFORE TRUNCATE ON public.citizen_report_attachments
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citizen_report_attachment_mutation();
CREATE TRIGGER citizen_report_attachment_bytes_no_mutation
  BEFORE UPDATE OR DELETE ON public.citizen_report_attachment_bytes
  FOR EACH ROW EXECUTE FUNCTION public.reject_citizen_report_attachment_mutation();
CREATE TRIGGER citizen_report_attachment_bytes_no_truncate
  BEFORE TRUNCATE ON public.citizen_report_attachment_bytes
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_citizen_report_attachment_mutation();

COMMENT ON TABLE public.citizen_report_attachments IS
  'Showcase-only immutable citizen photo metadata and owner-scoped upload references. Three photos maximum; fresh insert requires active current owner and SUBMITTED parent. This insert gate is not token authorization. Exact completed replay/recovery must reauthorize and return existing metadata without a fresh insert. No historical backfill, public URLs, actor verification, moderation or production evidence claim.';
COMMENT ON TABLE public.citizen_report_attachment_bytes IS
  'Private bounded received JPEG/PNG bytes, atomically committed with metadata. Never include in JSON metadata/list, logs or public file serving. May contain EXIF/private metadata. Server must fully decode/validate before insertion and verify stored length/hash/type before authenticated download. This DB table is not an EXIF-stripped preview or forensic evidence archive.';
COMMENT ON COLUMN public.citizen_report_attachments.submission_id IS
  'Stable reviewed upload reference scoped by citizen. Exact parent/digest/length/type envelope is immutable; do not replace the UUID or staged bytes after uncertain delivery. SQL uniqueness alone does not implement authorized payload comparison or HTTP replay.';
COMMENT ON COLUMN public.citizen_report_attachments.recorded_at IS
  'Server metadata insertion time, not photo capture time, independently verified event time or transaction commit time. Existing report timestamps remain unchanged.';

DO $empty_guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.citizen_report_attachments)
     OR EXISTS (SELECT 1 FROM public.citizen_report_attachment_bytes) THEN
    RAISE EXCEPTION 'Both new citizen photo tables must be empty at installation.';
  END IF;
END
$empty_guard$;

COMMIT;

-- Expected after approved stopped-writer first installation: true, true, 0, 0, 3, 7, 2.
-- Counts/metadata only; never select photo bytes, hashes, identities or report text here.
SELECT
  current_database() AS database_name,
  to_regclass('public.citizen_report_attachments') IS NOT NULL AS attachment_metadata_created,
  to_regclass('public.citizen_report_attachment_bytes') IS NOT NULL AS attachment_bytes_created,
  (SELECT count(*) FROM public.citizen_report_attachments) AS initial_metadata_rows,
  (SELECT count(*) FROM public.citizen_report_attachment_bytes) AS initial_byte_rows,
  (SELECT count(*) FROM pg_constraint
    WHERE conrelid IN ('public.citizen_report_attachments'::regclass,
                       'public.citizen_report_attachment_bytes'::regclass)
      AND contype = 'f' AND convalidated) AS validated_new_foreign_keys,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid IN ('public.citizen_report_attachments'::regclass,
                      'public.citizen_report_attachment_bytes'::regclass)
      AND NOT tgisinternal AND tgenabled = 'O') AS enabled_attachment_triggers,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid = 'public.citizen_reports'::regclass
      AND tgname IN ('citizen_report_capture_insert', 'citizen_report_capture_status')
      AND NOT tgisinternal AND tgenabled = 'O') AS preserved_report_capture_triggers;
