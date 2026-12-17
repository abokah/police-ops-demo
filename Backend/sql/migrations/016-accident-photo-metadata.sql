-- NEW: Backend/sql/migrations/016-accident-photo-metadata.sql
-- ISOLATED TEST ONLY: police_app_rebuild_012_test. Execute ENTIRE file ONCE.
-- Stop if this filename already exists; never overwrite a different migration.
-- Requires 014/015 + incidents/officers/incident_assignments. Adds EMPTY metadata
-- tables/guards only. NO photo bytes, paths, demo rows, routes or upload enablement.
-- Does not rewrite existing incidents/scenes or change the private binding file.
-- SQL metadata does NOT prove image validity, actual file existence, durable
-- storage, authenticated identity, authenticity, encryption or chain of custody.
-- SQL actor IDs are claims. Owners/superusers can bypass triggers/permissions.
-- First version: original bytes AND attachment caption are immutable after add;
-- caption correction/removal/retention require a separately reviewed future design.
--
-- FUTURE API / STORAGE CONTRACT (NOT IMPLEMENTED BY THIS MIGRATION):
-- 1. Authenticate and authorize current incident access BEFORE accepting bytes or
--    disclosing/replaying a journal. Actor comes from auth, never request body.
-- 2. Reserve bounded image admission before route-specific multipart parsing.
--    Validate/decode + hash exact received bytes; verify preserved bytes at storage.
-- 3. Serialize the SAME submission across workers/restarts using a dedicated
--    connection/appropriate lock held across filesystem phases. No silent retries.
-- 4. Lock parent FIRST, journal SECOND, attachment THIRD when applicable.
--    Authorize/validate ACCIDENT, unlocked status and reviewed parent version;
--    insert immutable PENDING envelope, then commit it BEFORE filesystem work.
--    Pending/failed attempts do NOT advance parent version or scene history.
-- 5. Recheck actual database/namespace/root/file ACLs. Explicitly design/verify
--    private file layout; current binding inspector permits ONLY its JSON file.
--    Use reserved server-generated attachment UUID, validated MIME-derived suffix,
--    exclusive writes, hash checks and crash reconciliation. No client paths.
-- 6. Finalize in ONE transaction: lock parent/journal, reauthorize/recheck locks
--    and original reviewed version, verify private bytes, INSERT attachment, then
--    mark its journal COMPLETED with the original 201 response. Do NOT separately
--    bump parent or insert history: attachment triggers do both automatically.
--    Keep deferred consistency triggers deferred until BOTH statements finish.
-- 7. COMPLETED replay returns original receipt only AFTER CURRENT access check;
--    bypass mutable edit/version checks for authorized replay, never reopen locks.
--    FAILED is terminal; PENDING is NOT a receipt. Never auto-rebind/rebase/retry.
--    Failures/SQL rollback may leave private bytes: operator/recovery policy needed.
-- 8. Authenticated file reads must reauthorize and verify metadata/private bytes;
--    never express.static. Whitelist response fields; never return paths, namespace
--    IDs, EXIF, credentials or raw storage errors. Malware/preview policy pending.
-- Existing legacy incident timestamp convention is retained; no UTC conversion.
-- On any error STOP. If needed ROLLBACK in the same Query Tool before diagnostics.

BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

DO $preflight$
DECLARE name TEXT;
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test'
     OR current_setting('session_replication_role') <> 'origin' THEN
    RAISE EXCEPTION 'Photo metadata migration requires the isolated test database and normal origin triggers.';
  END IF;
  IF to_regclass('public.incidents') IS NULL OR to_regclass('public.officers') IS NULL
     OR to_regclass('public.incident_assignments') IS NULL
     OR to_regclass('public.incident_accident_scenes') IS NULL
     OR to_regclass('public.accident_evidence_storage_namespace') IS NULL THEN
    RAISE EXCEPTION 'Required baseline/014/015 tables are missing. Stop and review.';
  END IF;
  IF (SELECT COUNT(*) FROM public.accident_evidence_storage_namespace) <> 1
     OR NOT EXISTS (SELECT 1 FROM public.accident_evidence_storage_namespace
       WHERE singleton AND deployment_scope='ISOLATED_TEST'
         AND database_name_at_creation=current_database()) THEN
    RAISE EXCEPTION 'Exactly one valid test namespace is required.';
  END IF;
  IF (SELECT COUNT(*) FROM pg_catalog.pg_trigger
      WHERE tgrelid='public.accident_evidence_storage_namespace'::regclass
        AND NOT tgisinternal AND tgenabled='O'
        AND tgname IN ('accident_evidence_namespace_no_update_delete',
                       'accident_evidence_namespace_no_truncate')) <> 2 THEN
    RAISE EXCEPTION 'Enabled namespace guards are required.';
  END IF;
  FOREACH name IN ARRAY ARRAY['incident_accident_attachments',
    'incident_accident_attachment_history','incident_accident_attachment_submissions'] LOOP
    IF to_regclass('public.' || name) IS NOT NULL THEN
      RAISE EXCEPTION 'Photo metadata table already exists: %. No replacement allowed.', name;
    END IF;
  END LOOP;
  FOREACH name IN ARRAY ARRAY[
    'assert_accident_photo_edit_context(uuid,uuid,integer)',
    'guard_accident_photo_submission()', 'guard_accident_photo_attachment()',
    'audit_accident_photo_attachment()', 'verify_accident_photo_completion()',
    'block_accident_photo_retention_changes()'] LOOP
    IF to_regprocedure('public.' || name) IS NOT NULL THEN
      RAISE EXCEPTION 'Photo metadata function already exists. No replacement allowed.';
    END IF;
  END LOOP;
END;
$preflight$;

CREATE TABLE public.incident_accident_attachment_submissions (
  submission_id UUID PRIMARY KEY,
  officer_id UUID NOT NULL REFERENCES public.officers(id),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE RESTRICT,
  attachment_id UUID NOT NULL UNIQUE DEFAULT pg_catalog.gen_random_uuid(),
  namespace_id UUID NOT NULL REFERENCES public.accident_evidence_storage_namespace(namespace_id),
  expected_incident_version INTEGER NOT NULL CHECK (expected_incident_version BETWEEN 1 AND 2147483646),
  change_reason TEXT NOT NULL CHECK (char_length(btrim(change_reason)) BETWEEN 5 AND 2000),
  caption TEXT CHECK (caption IS NULL OR char_length(btrim(caption)) BETWEEN 1 AND 2000),
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg','image/png')),
  byte_length INTEGER NOT NULL CHECK (byte_length BETWEEN 1 AND 8388608),
  sha256_hex TEXT NOT NULL CHECK (sha256_hex ~ '^[0-9a-f]{64}$'),
  pixel_width INTEGER NOT NULL CHECK (pixel_width BETWEEN 1 AND 10000),
  pixel_height INTEGER NOT NULL CHECK (pixel_height BETWEEN 1 AND 10000),
  state TEXT NOT NULL DEFAULT 'PENDING' CHECK (state IN ('PENDING','COMPLETED','FAILED')),
  response_status INTEGER,
  response_payload JSONB CHECK (response_payload IS NULL OR jsonb_typeof(response_payload)='object'),
  failure_code TEXT CHECK (failure_code IS NULL OR failure_code ~ '^[A-Z][A-Z0-9_]{0,63}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp() CHECK (isfinite(created_at)),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp() CHECK (isfinite(updated_at)),
  finished_at TIMESTAMPTZ CHECK (finished_at IS NULL OR isfinite(finished_at)),
  CONSTRAINT photo_submission_pixel_limit CHECK (pixel_width::BIGINT * pixel_height <= 20000000),
  CONSTRAINT photo_submission_identity_key UNIQUE (submission_id,officer_id,incident_id,attachment_id,namespace_id),
  CONSTRAINT photo_submission_state_receipt CHECK (
    (state='PENDING' AND response_status IS NULL AND response_payload IS NULL
      AND failure_code IS NULL AND finished_at IS NULL)
    OR (state='COMPLETED' AND response_status=201 AND response_payload IS NOT NULL
      AND failure_code IS NULL AND finished_at IS NOT NULL)
    OR (state='FAILED' AND response_status IS NOT NULL
      AND response_status IN (400,403,404,409,413,415,422,500,503)
      AND response_payload IS NOT NULL AND failure_code IS NOT NULL AND finished_at IS NOT NULL)
  )
);
CREATE INDEX photo_submission_owner_idx ON public.incident_accident_attachment_submissions(officer_id,incident_id,created_at DESC);
CREATE INDEX photo_submission_pending_idx ON public.incident_accident_attachment_submissions(created_at) WHERE state='PENDING';

CREATE TABLE public.incident_accident_attachments (
  id UUID PRIMARY KEY,
  submission_id UUID NOT NULL UNIQUE,
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE RESTRICT,
  namespace_id UUID NOT NULL REFERENCES public.accident_evidence_storage_namespace(namespace_id),
  created_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  caption TEXT CHECK (caption IS NULL OR char_length(btrim(caption)) BETWEEN 1 AND 2000),
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg','image/png')),
  file_extension TEXT GENERATED ALWAYS AS
    (CASE mime_type WHEN 'image/jpeg' THEN 'jpg' WHEN 'image/png' THEN 'png' END) STORED,
  byte_length INTEGER NOT NULL CHECK (byte_length BETWEEN 1 AND 8388608),
  sha256_hex TEXT NOT NULL CHECK (sha256_hex ~ '^[0-9a-f]{64}$'),
  pixel_width INTEGER NOT NULL CHECK (pixel_width BETWEEN 1 AND 10000),
  pixel_height INTEGER NOT NULL CHECK (pixel_height BETWEEN 1 AND 10000),
  previous_incident_version INTEGER NOT NULL CHECK (previous_incident_version > 0),
  incident_version INTEGER NOT NULL DEFAULT 1,
  change_reason TEXT NOT NULL CHECK (char_length(btrim(change_reason)) BETWEEN 5 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp() CHECK (isfinite(created_at)),
  CONSTRAINT photo_attachment_pixel_limit CHECK (pixel_width::BIGINT * pixel_height <= 20000000),
  CONSTRAINT photo_attachment_version_step CHECK (incident_version=previous_incident_version+1),
  CONSTRAINT photo_attachment_journal_identity_fk FOREIGN KEY
    (submission_id,created_by_officer_id,incident_id,id,namespace_id)
    REFERENCES public.incident_accident_attachment_submissions
    (submission_id,officer_id,incident_id,attachment_id,namespace_id) ON DELETE RESTRICT
);
CREATE INDEX photo_attachment_incident_idx ON public.incident_accident_attachments(incident_id,created_at DESC,id);

CREATE TABLE public.incident_accident_attachment_history (
  id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  attachment_id UUID NOT NULL UNIQUE REFERENCES public.incident_accident_attachments(id) ON DELETE RESTRICT,
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE RESTRICT,
  edited_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  event_type TEXT NOT NULL CHECK (event_type='ACCIDENT_PHOTO_ADDED'),
  change_reason TEXT NOT NULL CHECK (char_length(btrim(change_reason)) BETWEEN 5 AND 2000),
  previous_version INTEGER NOT NULL CHECK (previous_version > 0),
  new_version INTEGER NOT NULL CHECK (new_version=previous_version+1),
  before_data JSONB NOT NULL CHECK (jsonb_typeof(before_data)='object'),
  after_data JSONB NOT NULL CHECK (jsonb_typeof(after_data)='object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp() CHECK (isfinite(created_at))
);
CREATE INDEX photo_history_incident_idx ON public.incident_accident_attachment_history(incident_id,created_at DESC,id);

CREATE FUNCTION public.assert_accident_photo_edit_context(p_incident UUID,p_actor UUID,p_version INTEGER)
RETURNS INTEGER LANGUAGE plpgsql SET search_path=pg_catalog,public AS $context$
DECLARE parent_row public.incidents%ROWTYPE; actor_role TEXT;
BEGIN
  IF current_database()<>'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Photo metadata writes are isolated-test-only.' USING ERRCODE='23514';
  END IF;
  SELECT * INTO parent_row FROM public.incidents WHERE id=p_incident FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Incident not found.' USING ERRCODE='23503'; END IF;
  SELECT role INTO actor_role FROM public.officers WHERE id=p_actor;
  IF NOT FOUND OR actor_role IS NULL THEN RAISE EXCEPTION 'Editing officer not found.' USING ERRCODE='23503'; END IF;
  IF actor_role<>'ADMIN' AND parent_row.reported_by_officer_id IS DISTINCT FROM p_actor
     AND NOT EXISTS (SELECT 1 FROM public.incident_assignments a
       WHERE a.incident_id=p_incident AND a.officer_id=p_actor AND a.revoked_at IS NULL) THEN
    RAISE EXCEPTION 'Incident not found for this editing officer.' USING ERRCODE='42501';
  END IF;
  IF parent_row.incident_type<>'ACCIDENT' THEN
    RAISE EXCEPTION 'Accident photos require an ACCIDENT incident; do not silently reclassify GENERAL records.' USING ERRCODE='23514';
  END IF;
  IF parent_row.status IN ('APPROVED','CLOSED') THEN
    RAISE EXCEPTION 'Incident is locked. An admin must reopen it to UNDER_REVIEW with a reason before adding accident photos.' USING ERRCODE='23514';
  END IF;
  IF p_version IS DISTINCT FROM parent_row.row_version THEN
    RAISE EXCEPTION 'Incident changed. Refresh and review before retrying.' USING ERRCODE='40001';
  END IF;
  RETURN parent_row.row_version;
END;
$context$;

CREATE FUNCTION public.guard_accident_photo_submission() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path=pg_catalog,public AS $journal_guard$
DECLARE ready public.incident_accident_attachments%ROWTYPE;
  mutable TEXT[] := ARRAY['state','response_status','response_payload','failure_code','updated_at','finished_at'];
BEGIN
  IF TG_OP='DELETE' THEN
    RAISE EXCEPTION 'Photo upload journal deletion is not enabled.' USING ERRCODE='23514';
  END IF;
  IF current_database()<>'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Photo metadata writes are isolated-test-only.' USING ERRCODE='23514';
  END IF;
  IF TG_OP='INSERT' THEN
    PERFORM public.assert_accident_photo_edit_context(NEW.incident_id,NEW.officer_id,NEW.expected_incident_version);
    IF NEW.state IS DISTINCT FROM 'PENDING' OR NEW.response_status IS NOT NULL
       OR NEW.response_payload IS NOT NULL OR NEW.failure_code IS NOT NULL OR NEW.finished_at IS NOT NULL THEN
      RAISE EXCEPTION 'New photo journals must begin PENDING without a receipt.' USING ERRCODE='23514';
    END IF;
    NEW.change_reason := btrim(NEW.change_reason);
    IF NEW.caption IS NOT NULL THEN NEW.caption := btrim(NEW.caption); END IF;
    NEW.created_at := clock_timestamp(); NEW.updated_at := NEW.created_at;
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW)-mutable) IS DISTINCT FROM (to_jsonb(OLD)-mutable) THEN
    RAISE EXCEPTION 'Photo journal original envelope/identity cannot change.' USING ERRCODE='23514';
  END IF;
  IF OLD.state<>'PENDING' OR NEW.state NOT IN ('COMPLETED','FAILED') OR NEW.state IS NULL THEN
    RAISE EXCEPTION 'Only PENDING-to-COMPLETED/FAILED transitions are allowed; terminal receipts are immutable.' USING ERRCODE='23514';
  END IF;
  SELECT * INTO ready FROM public.incident_accident_attachments WHERE submission_id=NEW.submission_id;
  IF NEW.state='FAILED' THEN
    -- Operational failure recording is not an incident edit and does not bump
    -- parent. May record failure after revocation/locking; API still controls access.
    IF FOUND THEN RAISE EXCEPTION 'A published attachment cannot be marked FAILED.' USING ERRCODE='23514'; END IF;
  ELSE
    IF NOT FOUND THEN RAISE EXCEPTION 'Completed journal requires its attachment in the same transaction.' USING ERRCODE='23514'; END IF;
    PERFORM public.assert_accident_photo_edit_context(NEW.incident_id,NEW.officer_id,ready.incident_version);
    IF ready.previous_incident_version IS DISTINCT FROM NEW.expected_incident_version
       OR NEW.response_status IS DISTINCT FROM 201 OR NEW.failure_code IS NOT NULL
       OR NEW.response_payload->>'attachmentId' IS DISTINCT FROM ready.id::TEXT
       OR NEW.response_payload->>'incidentId' IS DISTINCT FROM NEW.incident_id::TEXT
       OR NEW.response_payload->>'incidentVersion' IS DISTINCT FROM ready.incident_version::TEXT
       OR jsonb_typeof(NEW.response_payload->'incidentVersion') IS DISTINCT FROM 'number' THEN
      RAISE EXCEPTION 'Completed receipt must match the original attachment/incident/version and HTTP 201.' USING ERRCODE='23514';
    END IF;
  END IF;
  NEW.updated_at := clock_timestamp(); NEW.finished_at := NEW.updated_at;
  RETURN NEW;
END;
$journal_guard$;
CREATE TRIGGER photo_submission_guard BEFORE INSERT OR UPDATE OR DELETE
  ON public.incident_accident_attachment_submissions FOR EACH ROW EXECUTE FUNCTION public.guard_accident_photo_submission();

CREATE FUNCTION public.guard_accident_photo_attachment() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path=pg_catalog,public AS $attachment_guard$
DECLARE journal public.incident_accident_attachment_submissions%ROWTYPE; version_now INTEGER;
BEGIN
  IF TG_OP<>'INSERT' THEN
    RAISE EXCEPTION 'Added photo metadata/caption cannot be changed or deleted in this first version.' USING ERRCODE='23514';
  END IF;
  version_now := public.assert_accident_photo_edit_context(NEW.incident_id,NEW.created_by_officer_id,NEW.previous_incident_version);
  IF version_now>=2147483647 THEN RAISE EXCEPTION 'Incident version limit reached.' USING ERRCODE='23514'; END IF;
  SELECT * INTO journal FROM public.incident_accident_attachment_submissions
    WHERE submission_id=NEW.submission_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pending photo journal not found.' USING ERRCODE='23503'; END IF;
  IF journal.state<>'PENDING' OR
     ROW(NEW.id,NEW.incident_id,NEW.namespace_id,NEW.created_by_officer_id,
       NEW.previous_incident_version,NEW.change_reason,NEW.caption,NEW.mime_type,
       NEW.byte_length,NEW.sha256_hex,NEW.pixel_width,NEW.pixel_height)
     IS DISTINCT FROM ROW(journal.attachment_id,journal.incident_id,journal.namespace_id,journal.officer_id,
       journal.expected_incident_version,journal.change_reason,journal.caption,journal.mime_type,
       journal.byte_length,journal.sha256_hex,journal.pixel_width,journal.pixel_height) THEN
    RAISE EXCEPTION 'Photo metadata must match the immutable PENDING journal envelope.' USING ERRCODE='23514';
  END IF;
  NEW.incident_version := version_now+1; NEW.created_at := clock_timestamp();
  -- SAME legacy convention as 014; do not convert occurrence/location timestamps.
  UPDATE public.incidents SET row_version=NEW.incident_version,updated_at=NOW(),
    updated_by_officer_id=NEW.created_by_officer_id WHERE id=NEW.incident_id;
  RETURN NEW;
END;
$attachment_guard$;
CREATE TRIGGER photo_attachment_guard BEFORE INSERT OR UPDATE OR DELETE
  ON public.incident_accident_attachments FOR EACH ROW EXECUTE FUNCTION public.guard_accident_photo_attachment();

CREATE FUNCTION public.audit_accident_photo_attachment() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path=pg_catalog,public AS $audit$
BEGIN
  INSERT INTO public.incident_accident_attachment_history(attachment_id,incident_id,edited_by_officer_id,
    event_type,change_reason,previous_version,new_version,before_data,after_data)
  VALUES (NEW.id,NEW.incident_id,NEW.created_by_officer_id,'ACCIDENT_PHOTO_ADDED',NEW.change_reason,
    NEW.previous_incident_version,NEW.incident_version,'{}'::JSONB,to_jsonb(NEW));
  RETURN NEW;
END;
$audit$;
CREATE TRIGGER photo_attachment_audit AFTER INSERT ON public.incident_accident_attachments
  FOR EACH ROW EXECUTE FUNCTION public.audit_accident_photo_attachment();

CREATE FUNCTION public.verify_accident_photo_completion() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path=pg_catalog,public AS $consistency$
DECLARE journal public.incident_accident_attachment_submissions%ROWTYPE;
  ready public.incident_accident_attachments%ROWTYPE; has_attachment BOOLEAN;
BEGIN
  -- Read CURRENT rows, not stale queued NEW state; several events may be queued.
  SELECT * INTO journal FROM public.incident_accident_attachment_submissions WHERE submission_id=NEW.submission_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Photo journal missing at deferred completion check.' USING ERRCODE='23514'; END IF;
  SELECT * INTO ready FROM public.incident_accident_attachments WHERE submission_id=journal.submission_id;
  has_attachment := FOUND;
  IF journal.state='COMPLETED' THEN
    IF NOT has_attachment OR ready.id IS DISTINCT FROM journal.attachment_id
       OR ready.incident_id IS DISTINCT FROM journal.incident_id
       OR ready.created_by_officer_id IS DISTINCT FROM journal.officer_id
       OR ready.namespace_id IS DISTINCT FROM journal.namespace_id
       OR ready.previous_incident_version IS DISTINCT FROM journal.expected_incident_version THEN
      RAISE EXCEPTION 'COMPLETED journal and attachment must commit together with matching identity.' USING ERRCODE='23514';
    END IF;
  ELSIF has_attachment THEN
    RAISE EXCEPTION 'PENDING/FAILED journal cannot commit with an attachment. Finalize atomically.' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END;
$consistency$;
CREATE CONSTRAINT TRIGGER photo_submission_completion_check
  AFTER INSERT OR UPDATE ON public.incident_accident_attachment_submissions
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.verify_accident_photo_completion();
CREATE CONSTRAINT TRIGGER photo_attachment_completion_check
  AFTER INSERT ON public.incident_accident_attachments
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.verify_accident_photo_completion();

CREATE FUNCTION public.block_accident_photo_retention_changes() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path=pg_catalog,public AS $retain$
BEGIN
  RAISE EXCEPTION 'Photo metadata/history/journal retention changes are not enabled.' USING ERRCODE='23514';
  RETURN NULL;
END;
$retain$;
CREATE TRIGGER photo_history_no_update_delete BEFORE UPDATE OR DELETE
  ON public.incident_accident_attachment_history FOR EACH ROW EXECUTE FUNCTION public.block_accident_photo_retention_changes();
CREATE TRIGGER photo_history_no_truncate BEFORE TRUNCATE
  ON public.incident_accident_attachment_history FOR EACH STATEMENT EXECUTE FUNCTION public.block_accident_photo_retention_changes();
CREATE TRIGGER photo_attachment_no_truncate BEFORE TRUNCATE
  ON public.incident_accident_attachments FOR EACH STATEMENT EXECUTE FUNCTION public.block_accident_photo_retention_changes();
CREATE TRIGGER photo_submission_no_truncate BEFORE TRUNCATE
  ON public.incident_accident_attachment_submissions FOR EACH STATEMENT EXECUTE FUNCTION public.block_accident_photo_retention_changes();

REVOKE ALL ON TABLE public.incident_accident_attachment_submissions,
  public.incident_accident_attachments,public.incident_accident_attachment_history FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assert_accident_photo_edit_context(UUID,UUID,INTEGER),
  public.guard_accident_photo_submission(),public.guard_accident_photo_attachment(),
  public.audit_accident_photo_attachment(),public.verify_accident_photo_completion(),
  public.block_accident_photo_retention_changes() FROM PUBLIC;

COMMENT ON TABLE public.incident_accident_attachment_submissions IS
  'Immutable original upload envelope and terminal receipt. PENDING is durable intent, not a completed photo. Auth before replay. SQL/FS are not one transaction; worker serialization and reconciliation remain pending.';
COMMENT ON TABLE public.incident_accident_attachments IS
  'Completed received-image metadata only; SQL does not prove private bytes exist or are valid. Parent version and history are advanced once by triggers. No static/public files or metadata edits in this first version.';
COMMENT ON TABLE public.incident_accident_attachment_history IS
  'One transactional PHOTO_ADDED snapshot per immutable attachment. Not tamper-proof evidence storage; reads require current incident access.';

COMMIT;

-- Read-only installation checks. All three tables should be EMPTY (zero rows).
SELECT current_database() AS database_name;
SELECT 'attachments' AS metadata_table,COUNT(*) AS rows FROM public.incident_accident_attachments
UNION ALL SELECT 'attachment_history',COUNT(*) FROM public.incident_accident_attachment_history
UNION ALL SELECT 'attachment_submissions',COUNT(*) FROM public.incident_accident_attachment_submissions;
SELECT tgrelid::regclass AS metadata_table,tgname AS trigger_name,tgenabled AS enabled,
       tgdeferrable AS deferrable,tginitdeferred AS initially_deferred
FROM pg_catalog.pg_trigger
WHERE tgrelid IN ('public.incident_accident_attachments'::regclass,
  'public.incident_accident_attachment_history'::regclass,
  'public.incident_accident_attachment_submissions'::regclass)
  AND NOT tgisinternal
ORDER BY metadata_table,trigger_name;
