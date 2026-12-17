-- NEW TEST: Backend/sql/tests/accident-photo-access-and-lock-rollback-test.sql
-- NOT a migration. Run ENTIRE file only in police_app_rebuild_012_test.
-- Requires 009/014/015/016, empty photo tables, PD1001 ADMIN and PD2001 PATROL_OFFICER.
-- Never COMMIT. All fixtures, assignments, journals, versions and temporary helper
-- functions roll back. No image files, filesystem operations or namespace changes.
-- Stop other test-data mutations while running. Existing scenes need NOT be empty.
-- Tests CLAIMED SQL actors, sequential access/lock/version checks and rollback only.
-- Does NOT prove HTTP authentication/read/replay authorization, concurrent
-- revocation, uploaded image validity, file durability or production security.
-- Assignment/revocation/status setup is explicit synthetic SQL, NOT those APIs.
-- If interrupted/error: STOP; ROLLBACK; in this Query Tool if needed. Report FIRST error.

BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='90s';

DO $preflight$
BEGIN
  IF current_database()<>'police_app_rebuild_012_test'
     OR current_setting('session_replication_role')<>'origin' THEN
    RAISE EXCEPTION 'STOP: requires isolated test database and normal origin triggers.';
  END IF;
  IF (SELECT COUNT(*) FROM public.incident_accident_attachments)<>0
     OR (SELECT COUNT(*) FROM public.incident_accident_attachment_history)<>0
     OR (SELECT COUNT(*) FROM public.incident_accident_attachment_submissions)<>0 THEN
    RAISE EXCEPTION 'STOP: initial photo tables must be empty. Do not delete existing records.';
  END IF;
  IF (SELECT COUNT(*) FROM pg_catalog.pg_trigger
      WHERE tgrelid IN ('public.incident_accident_attachments'::regclass,
        'public.incident_accident_attachment_history'::regclass,
        'public.incident_accident_attachment_submissions'::regclass)
        AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
        'photo_submission_guard','photo_attachment_guard','photo_attachment_audit',
        'photo_submission_completion_check','photo_attachment_completion_check',
        'photo_history_no_update_delete','photo_history_no_truncate',
        'photo_attachment_no_truncate','photo_submission_no_truncate'))<>9 THEN
    RAISE EXCEPTION 'STOP: nine enabled metadata guards are required.';
  END IF;
END;
$preflight$;

-- Temporary test helpers execute actual guarded INSERTs, not just context calls.
-- Synthetic MIME/hash/dimensions are metadata claims, not decoded images.
CREATE FUNCTION pg_temp.photo_access_test_pending(
  p_actor UUID,p_incident UUID,p_namespace UUID,p_version INTEGER
) RETURNS UUID LANGUAGE plpgsql AS $pending$
DECLARE reference UUID := gen_random_uuid();
BEGIN
  INSERT INTO public.incident_accident_attachment_submissions(
    submission_id,officer_id,incident_id,namespace_id,expected_incident_version,
    change_reason,caption,mime_type,byte_length,sha256_hex,pixel_width,pixel_height)
  VALUES(reference,p_actor,p_incident,p_namespace,p_version,
    'Synthetic reviewed photo access test','Synthetic metadata; no file exists',
    'image/png',128,repeat('b',64),2,2);
  RETURN reference;
END;
$pending$;

CREATE FUNCTION pg_temp.photo_access_test_try_attachment(p_submission UUID)
RETURNS VOID LANGUAGE plpgsql AS $attachment$
DECLARE inserted_count BIGINT;
BEGIN
  INSERT INTO public.incident_accident_attachments(
    id,submission_id,incident_id,namespace_id,created_by_officer_id,caption,
    mime_type,byte_length,sha256_hex,pixel_width,pixel_height,
    previous_incident_version,change_reason)
  SELECT attachment_id,submission_id,incident_id,namespace_id,officer_id,caption,
    mime_type,byte_length,sha256_hex,pixel_width,pixel_height,
    expected_incident_version,change_reason
  FROM public.incident_accident_attachment_submissions WHERE submission_id=p_submission;
  GET DIAGNOSTICS inserted_count=ROW_COUNT;
  IF inserted_count<>1 THEN RAISE EXCEPTION 'FAIL: expected exactly one attempted attachment.'; END IF;
END;
$attachment$;

DO $test$
DECLARE
  admin_id UUID; patrol_id UUID; ns UUID;
  reporter_incident UUID := gen_random_uuid();
  assigned_incident UUID := gen_random_uuid();
  general_incident UUID := gen_random_uuid();
  assignment_id UUID;
  reporter_pending UUID; admin_other_pending UUID;
  admin_owner_pending UUID; assigned_pending UUID;
  original_pending JSONB; parent_before JSONB; actual_snapshot JSONB;
  original_incidents JSONB; original_assignments JSONB; original_namespace JSONB;
  original_scene_count BIGINT; original_scene_history BIGINT; original_scene_submissions BIGINT;
  expected_message TEXT := 'Incident is locked. An admin must reopen it to UNDER_REVIEW with a reason before adding accident photos.';
  locked_status TEXT;
BEGIN
  SELECT id INTO admin_id FROM public.officers WHERE police_id='PD1001' AND role='ADMIN';
  SELECT id INTO patrol_id FROM public.officers WHERE police_id='PD2001' AND role='PATROL_OFFICER';
  IF admin_id IS NULL OR patrol_id IS NULL OR admin_id=patrol_id THEN
    RAISE EXCEPTION 'STOP: distinct demonstration admin and patrol fixtures are required.';
  END IF;
  IF (SELECT COUNT(*) FROM public.accident_evidence_storage_namespace)<>1 THEN
    RAISE EXCEPTION 'STOP: exactly one storage namespace is required.';
  END IF;
  SELECT namespace_id INTO ns FROM public.accident_evidence_storage_namespace
    WHERE singleton AND deployment_scope='ISOLATED_TEST' AND database_name_at_creation=current_database();
  IF ns IS NULL THEN RAISE EXCEPTION 'STOP: valid test namespace missing.'; END IF;
  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::JSONB) INTO original_incidents FROM public.incidents i;
  SELECT COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::JSONB) INTO original_assignments FROM public.incident_assignments a;
  SELECT to_jsonb(n) INTO original_namespace FROM public.accident_evidence_storage_namespace n;
  SELECT COUNT(*) INTO original_scene_count FROM public.incident_accident_scenes;
  SELECT COUNT(*) INTO original_scene_history FROM public.incident_accident_history;
  SELECT COUNT(*) INTO original_scene_submissions FROM public.incident_accident_submissions;

  BEGIN
    INSERT INTO public.incidents(id,incident_number,incident_type,status,title,description,
      occurred_at,reported_by_officer_id,location_text,created_at,updated_at,row_version)
    VALUES
      (reporter_incident,'DEMO-PHOTO-'||reporter_incident::TEXT,'ACCIDENT','UNDER_REVIEW',
       'SYNTHETIC photo reporter access','Rollback metadata claims only; no images.',
       TIMESTAMP '2026-10-12 09:00:00',patrol_id,'SYNTHETIC report location',
       TIMESTAMP '2026-10-12 09:00:00',TIMESTAMP '2026-10-12 09:00:00',1),
      (assigned_incident,'DEMO-PHOTO-'||assigned_incident::TEXT,'ACCIDENT','UNDER_REVIEW',
       'SYNTHETIC photo assignment access','Rollback metadata claims only; no images.',
       TIMESTAMP '2026-10-12 09:00:00',admin_id,'SYNTHETIC report location',
       TIMESTAMP '2026-10-12 09:00:00',TIMESTAMP '2026-10-12 09:00:00',1),
      (general_incident,'DEMO-PHOTO-'||general_incident::TEXT,'GENERAL','UNDER_REVIEW',
       'SYNTHETIC photo classification refusal','Rollback metadata claims only; no images.',
       TIMESTAMP '2026-10-12 09:00:00',admin_id,'SYNTHETIC report location',
       TIMESTAMP '2026-10-12 09:00:00',TIMESTAMP '2026-10-12 09:00:00',1);

    reporter_pending := pg_temp.photo_access_test_pending(patrol_id,reporter_incident,ns,1);
    IF (SELECT row_version FROM public.incidents WHERE id=reporter_incident)<>1 THEN
      RAISE EXCEPTION 'FAIL: original reporter pending attempt advanced parent.';
    END IF;
    RAISE NOTICE 'PASS 1: original patrol reporter may create PENDING metadata; no parent bump.';

    admin_other_pending := pg_temp.photo_access_test_pending(admin_id,reporter_incident,ns,1);
    IF (SELECT COUNT(*) FROM public.incident_accident_attachment_submissions WHERE incident_id=reporter_incident)<>2
       OR (SELECT row_version FROM public.incidents WHERE id=reporter_incident)<>1 THEN
      RAISE EXCEPTION 'FAIL: global admin access or pending isolation incorrect.';
    END IF;
    RAISE NOTICE 'PASS 2: admin non-reporter may create PENDING metadata on another officer''s unlocked accident.';

    SELECT to_jsonb(i) INTO parent_before FROM public.incidents i WHERE id=assigned_incident;
    BEGIN
      PERFORM pg_temp.photo_access_test_pending(patrol_id,assigned_incident,ns,1);
      RAISE EXCEPTION 'FAIL: unassigned patrol access was accepted.';
    EXCEPTION WHEN SQLSTATE '42501' THEN
      IF SQLERRM<>'Incident not found for this editing officer.' THEN RAISE; END IF;
    END;
    IF EXISTS(SELECT 1 FROM public.incident_accident_attachment_submissions WHERE incident_id=assigned_incident)
       OR (SELECT to_jsonb(i) FROM public.incidents i WHERE id=assigned_incident) IS DISTINCT FROM parent_before THEN
      RAISE EXCEPTION 'FAIL: unauthorized attempt changed journal or parent.';
    END IF;
    admin_owner_pending := pg_temp.photo_access_test_pending(admin_id,assigned_incident,ns,1);
    RAISE NOTICE 'PASS 3: unassigned patrol non-reporter rejected with expected access reason and no changes.';

    -- Parent-first synthetic assignment setup; real assignment API is NOT exercised.
    PERFORM id FROM public.incidents WHERE id=assigned_incident FOR UPDATE;
    INSERT INTO public.incident_assignments(incident_id,officer_id,assigned_by_officer_id,assignment_reason)
      VALUES(assigned_incident,patrol_id,admin_id,'Synthetic photo assignment test setup') RETURNING id INTO assignment_id;
    UPDATE public.incidents SET row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=admin_id
      WHERE id=assigned_incident;
    assigned_pending := pg_temp.photo_access_test_pending(patrol_id,assigned_incident,ns,2);
    IF (SELECT row_version FROM public.incidents WHERE id=assigned_incident)<>2 THEN
      RAISE EXCEPTION 'FAIL: active-assignee pending creation advanced parent.';
    END IF;
    SELECT to_jsonb(j) INTO original_pending FROM public.incident_accident_attachment_submissions j WHERE submission_id=assigned_pending;
    RAISE NOTICE 'PASS 4: active patrol assignee accepted at reviewed parent 2; pending itself adds no version.';

    PERFORM id FROM public.incidents WHERE id=assigned_incident FOR UPDATE;
    UPDATE public.incident_assignments SET revoked_at=GREATEST(clock_timestamp(),assigned_at),
      revoked_by_officer_id=admin_id,revocation_reason='Synthetic photo assignment revocation setup'
      WHERE id=assignment_id;
    UPDATE public.incidents SET row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=admin_id
      WHERE id=assigned_incident;
    SELECT to_jsonb(i) INTO parent_before FROM public.incidents i WHERE id=assigned_incident;
    BEGIN
      PERFORM pg_temp.photo_access_test_try_attachment(assigned_pending);
      RAISE EXCEPTION 'FAIL: revoked assignee finalized an earlier pending request.';
    EXCEPTION WHEN SQLSTATE '42501' THEN
      IF SQLERRM<>'Incident not found for this editing officer.' THEN RAISE; END IF;
    END;
    IF (SELECT to_jsonb(j) FROM public.incident_accident_attachment_submissions j WHERE submission_id=assigned_pending)
         IS DISTINCT FROM original_pending
       OR (SELECT to_jsonb(i) FROM public.incidents i WHERE id=assigned_incident) IS DISTINCT FROM parent_before
       OR EXISTS(SELECT 1 FROM public.incident_assignments WHERE id=assignment_id AND revoked_at IS NULL) THEN
      RAISE EXCEPTION 'FAIL: revoked-access refusal changed original pending/parent or lost revocation.';
    END IF;
    RAISE NOTICE 'PASS 5: revoked actor cannot finalize previously accepted pending metadata; original request/parent unchanged.';

    BEGIN
      PERFORM pg_temp.photo_access_test_pending(admin_id,assigned_incident,ns,2);
      RAISE EXCEPTION 'FAIL: stale admin journal was accepted.';
    EXCEPTION WHEN SQLSTATE '40001' THEN
      IF SQLERRM<>'Incident changed. Refresh and review before retrying.' THEN RAISE; END IF;
    END;
    RAISE NOTICE 'PASS 6: stale admin pending creation rejected at current parent 3.';
    BEGIN
      PERFORM pg_temp.photo_access_test_try_attachment(admin_owner_pending);
      RAISE EXCEPTION 'FAIL: stale earlier admin request finalized.';
    EXCEPTION WHEN SQLSTATE '40001' THEN
      IF SQLERRM<>'Incident changed. Refresh and review before retrying.' THEN RAISE; END IF;
    END;
    RAISE NOTICE 'PASS 7: stale original admin request cannot finalize after assignment/revocation version advances.';

    FOREACH locked_status IN ARRAY ARRAY['APPROVED','CLOSED'] LOOP
      UPDATE public.incidents SET status=locked_status,row_version=row_version+1,
        updated_at=NOW(),updated_by_officer_id=admin_id WHERE id=assigned_incident;
      SELECT to_jsonb(i) INTO parent_before FROM public.incidents i WHERE id=assigned_incident;
      BEGIN
        PERFORM pg_temp.photo_access_test_pending(admin_id,assigned_incident,ns,
          (SELECT row_version FROM public.incidents WHERE id=assigned_incident));
        RAISE EXCEPTION 'FAIL: locked admin pending creation accepted.';
      EXCEPTION WHEN check_violation THEN
        IF SQLERRM<>expected_message THEN RAISE; END IF;
      END;
      BEGIN
        PERFORM pg_temp.photo_access_test_try_attachment(admin_owner_pending);
        RAISE EXCEPTION 'FAIL: locked admin finalization accepted.';
      EXCEPTION WHEN check_violation THEN
        IF SQLERRM<>expected_message THEN RAISE; END IF;
      END;
      IF (SELECT to_jsonb(i) FROM public.incidents i WHERE id=assigned_incident) IS DISTINCT FROM parent_before THEN
        RAISE EXCEPTION 'FAIL: locked rejection changed parent.';
      END IF;
      IF locked_status='APPROVED' THEN
        RAISE NOTICE 'PASS 8: APPROVED blocks admin pending creation and earlier-request finalization; no reopening.';
      ELSE
        RAISE NOTICE 'PASS 9: CLOSED blocks admin pending creation and earlier-request finalization; no reopening.';
      END IF;
    END LOOP;

    SELECT to_jsonb(i) INTO parent_before FROM public.incidents i WHERE id=general_incident;
    BEGIN
      PERFORM pg_temp.photo_access_test_pending(admin_id,general_incident,ns,1);
      RAISE EXCEPTION 'FAIL: GENERAL incident accepted accident photo metadata.';
    EXCEPTION WHEN check_violation THEN
      IF SQLERRM<>'Accident photos require an ACCIDENT incident; do not silently reclassify GENERAL records.' THEN RAISE; END IF;
    END;
    IF (SELECT to_jsonb(i) FROM public.incidents i WHERE id=general_incident) IS DISTINCT FROM parent_before
       OR EXISTS(SELECT 1 FROM public.incident_accident_attachment_submissions WHERE incident_id=general_incident) THEN
      RAISE EXCEPTION 'FAIL: GENERAL refusal changed classification, parent or journal.';
    END IF;
    RAISE NOTICE 'PASS 10: GENERAL rejected without reclassification or parent/journal changes.';

    BEGIN
      PERFORM pg_temp.photo_access_test_pending(gen_random_uuid(),reporter_incident,ns,1);
      RAISE EXCEPTION 'FAIL: nonexistent claimed editing officer accepted.';
    EXCEPTION WHEN foreign_key_violation THEN
      IF SQLERRM<>'Editing officer not found.' THEN RAISE; END IF;
    END;
    IF (SELECT COUNT(*) FROM public.incident_accident_attachment_submissions)<>4
       OR EXISTS(SELECT 1 FROM public.incident_accident_attachment_submissions WHERE state<>'PENDING')
       OR (SELECT COUNT(*) FROM public.incident_accident_attachments)<>0
       OR (SELECT COUNT(*) FROM public.incident_accident_attachment_history)<>0
       OR (SELECT row_version FROM public.incidents WHERE id=assigned_incident) IS DISTINCT FROM 5
       OR (SELECT status FROM public.incidents WHERE id=assigned_incident) IS DISTINCT FROM 'CLOSED'
       OR (SELECT row_version FROM public.incidents WHERE id=reporter_incident) IS DISTINCT FROM 1
       OR (SELECT to_jsonb(i) FROM public.incidents i WHERE id=general_incident) IS DISTINCT FROM parent_before
       OR (SELECT to_jsonb(j) FROM public.incident_accident_attachment_submissions j WHERE submission_id=assigned_pending)
          IS DISTINCT FROM original_pending THEN
      RAISE EXCEPTION 'FAIL: negative checks changed expected pending-only metadata.';
    END IF;
    -- Force queued consistency checks: the four PENDING rows remain legitimate
    -- even though later revocation/locks prevent some from ever finalizing.
    SET CONSTRAINTS public.photo_submission_completion_check,public.photo_attachment_completion_check IMMEDIATE;
    SET CONSTRAINTS public.photo_submission_completion_check,public.photo_attachment_completion_check DEFERRED;
    RAISE NOTICE 'PASS 11: missing claimed officer rejected; four pending-only attempts, zero attachments/history.';

    RAISE EXCEPTION USING ERRCODE='PZ017',MESSAGE='CONTROLLED_PHOTO_ACCESS_FIXTURE_ROLLBACK';
  EXCEPTION WHEN SQLSTATE 'PZ017' THEN
    IF SQLERRM<>'CONTROLLED_PHOTO_ACCESS_FIXTURE_ROLLBACK' THEN RAISE; END IF;
  END;

  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::JSONB) INTO actual_snapshot FROM public.incidents i;
  IF actual_snapshot IS DISTINCT FROM original_incidents THEN RAISE EXCEPTION 'FAIL: original incidents not restored.'; END IF;
  SELECT COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::JSONB) INTO actual_snapshot FROM public.incident_assignments a;
  IF actual_snapshot IS DISTINCT FROM original_assignments THEN RAISE EXCEPTION 'FAIL: original assignments not restored.'; END IF;
  IF (SELECT to_jsonb(n) FROM public.accident_evidence_storage_namespace n) IS DISTINCT FROM original_namespace
     OR (SELECT COUNT(*) FROM public.incident_accident_scenes)<>original_scene_count
     OR (SELECT COUNT(*) FROM public.incident_accident_history)<>original_scene_history
     OR (SELECT COUNT(*) FROM public.incident_accident_submissions)<>original_scene_submissions
     OR (SELECT COUNT(*) FROM public.incident_accident_attachments)<>0
     OR (SELECT COUNT(*) FROM public.incident_accident_attachment_history)<>0
     OR (SELECT COUNT(*) FROM public.incident_accident_attachment_submissions)<>0 THEN
    RAISE EXCEPTION 'FAIL: namespace, scene counts or empty photo baseline not restored.';
  END IF;
  RAISE NOTICE 'PASS 12: controlled rollback restored original incident/assignment/namespace snapshots, scene counts and empty photo tables.';
  RAISE NOTICE 'ALL 12 PHOTO ACCESS AND LOCK ROLLBACK CHECKS PASSED; OUTER TRANSACTION WILL ROLL BACK.';
END;
$test$;

ROLLBACK;
SELECT current_database() AS database_name,
  (SELECT COUNT(*) FROM public.incident_accident_attachments) AS attachments,
  (SELECT COUNT(*) FROM public.incident_accident_attachment_history) AS attachment_history,
  (SELECT COUNT(*) FROM public.incident_accident_attachment_submissions) AS attachment_submissions;
