-- Accident Photo Metadata Rollback Test (NOT a migration)
-- Save: Backend/sql/tests/accident-photo-metadata-rollback-test.sql
-- Execute ENTIRE file only in police_app_rebuild_012_test after migration 016.
-- Never COMMIT. No real image bytes/files are used: hash/size/dimensions below are
-- SYNTHETIC METADATA CLAIMS, not proof of image validity or storage.
-- Requires the existing PD2001 PATROL_OFFICER demonstration account.
-- Creates its OWN synthetic incident/journals inside a controlled subtransaction;
-- rolls them back, verifies baseline restoration, then rolls back outer transaction.
-- Does NOT edit/delete existing demo incidents, namespace, files or permissions.
-- Tests SQL behavior only: not API auth/replay, process recovery, real committed
-- pending durability, concurrency, malware detection or filesystem crash safety.
-- Do not run other test-data mutations concurrently. No UUID/hash/private data
-- is printed. If any unexpected error occurs STOP and run ROLLBACK; in the same
-- Query Tool if needed; report FIRST error. Never disable triggers/drop tables.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '90s';

DO $test$
DECLARE
  actor UUID;
  ns UUID;
  incident UUID := gen_random_uuid();
  submission UUID := gen_random_uuid();
  failed_submission UUID := gen_random_uuid();
  journal public.incident_accident_attachment_submissions%ROWTYPE;
  added public.incident_accident_attachments%ROWTYPE;
  original_parent JSONB;
  current_parent JSONB;
  baseline_incidents JSONB;
  baseline_namespace JSONB;
  baseline_scene_count BIGINT;
  baseline_scene_history BIGINT;
  baseline_scene_submissions BIGINT;
  row_count BIGINT;
  safe_parent_fields TEXT[] := ARRAY['row_version','updated_at','updated_by_officer_id'];
BEGIN
  IF current_database()<>'police_app_rebuild_012_test'
     OR current_setting('session_replication_role')<>'origin' THEN
    RAISE EXCEPTION 'STOP: requires isolated test database and normal origin triggers.';
  END IF;
  IF (SELECT COUNT(*) FROM public.incident_accident_attachments)<>0
     OR (SELECT COUNT(*) FROM public.incident_accident_attachment_history)<>0
     OR (SELECT COUNT(*) FROM public.incident_accident_attachment_submissions)<>0 THEN
    RAISE EXCEPTION 'STOP: this initial metadata test requires empty photo tables. Never clear existing records to run it.';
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
    RAISE EXCEPTION 'STOP: expected enabled metadata guards are missing.';
  END IF;
  SELECT id INTO actor FROM public.officers WHERE police_id='PD2001' AND role='PATROL_OFFICER';
  IF actor IS NULL THEN RAISE EXCEPTION 'STOP: PD2001 patrol demonstration fixture is missing.'; END IF;
  IF (SELECT COUNT(*) FROM public.accident_evidence_storage_namespace)<>1 THEN
    RAISE EXCEPTION 'STOP: exactly one namespace is required.';
  END IF;
  SELECT namespace_id INTO ns FROM public.accident_evidence_storage_namespace
    WHERE singleton AND deployment_scope='ISOLATED_TEST' AND database_name_at_creation=current_database();
  IF ns IS NULL THEN RAISE EXCEPTION 'STOP: valid test namespace missing.'; END IF;
  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::JSONB) INTO baseline_incidents FROM public.incidents i;
  SELECT to_jsonb(n) INTO baseline_namespace FROM public.accident_evidence_storage_namespace n;
  SELECT COUNT(*) INTO baseline_scene_count FROM public.incident_accident_scenes;
  SELECT COUNT(*) INTO baseline_scene_history FROM public.incident_accident_history;
  SELECT COUNT(*) INTO baseline_scene_submissions FROM public.incident_accident_submissions;

  BEGIN
    -- Legacy timestamp literals are explicitly synthetic; no old timestamps are converted.
    INSERT INTO public.incidents(id,incident_number,incident_type,status,title,description,
      occurred_at,reported_by_officer_id,latitude,longitude,location_text,created_at,updated_at,row_version)
    VALUES(incident,'DEMO-PHOTO-'||incident::TEXT,'ACCIDENT','UNDER_REVIEW',
      'SYNTHETIC photo metadata rollback fixture','Metadata claims only; no image file exists. All work rolls back.',
      TIMESTAMP '2026-10-12 09:00:00',actor,13.45,-16.58,'SYNTHETIC original report location',
      TIMESTAMP '2026-10-12 09:00:00',TIMESTAMP '2026-10-12 09:00:00',1);
    SELECT to_jsonb(i) INTO original_parent FROM public.incidents i WHERE id=incident;

    INSERT INTO public.incident_accident_attachment_submissions(submission_id,officer_id,incident_id,
      namespace_id,expected_incident_version,change_reason,caption,mime_type,byte_length,sha256_hex,pixel_width,pixel_height)
    VALUES(submission,actor,incident,ns,1,'  Synthetic reviewed photo metadata test  ',
      '  Synthetic metadata, not an actual image  ','image/png',128,repeat('a',64),2,2)
    RETURNING * INTO journal;
    SET CONSTRAINTS public.photo_submission_completion_check,public.photo_attachment_completion_check IMMEDIATE;
    SET CONSTRAINTS public.photo_submission_completion_check,public.photo_attachment_completion_check DEFERRED;
    IF journal.state<>'PENDING' OR journal.response_status IS NOT NULL OR journal.response_payload IS NOT NULL
       OR journal.finished_at IS NOT NULL OR journal.change_reason<>'Synthetic reviewed photo metadata test'
       OR journal.caption<>'Synthetic metadata, not an actual image'
       OR (SELECT row_version FROM public.incidents WHERE id=incident)<>1
       OR EXISTS (SELECT 1 FROM public.incident_accident_attachments WHERE incident_id=incident)
       OR EXISTS (SELECT 1 FROM public.incident_accident_attachment_history WHERE incident_id=incident) THEN
      RAISE EXCEPTION 'FAIL: PENDING creation/normalization or parent isolation is incorrect.';
    END IF;
    RAISE NOTICE 'PASS 1: normalized PENDING envelope accepted; no attachment/history or parent version bump.';

    BEGIN
      UPDATE public.incident_accident_attachment_submissions SET byte_length=129 WHERE submission_id=submission;
      RAISE EXCEPTION 'FAIL: original pending metadata was mutable.';
    EXCEPTION WHEN check_violation THEN
      IF SQLERRM<>'Photo journal original envelope/identity cannot change.' THEN RAISE; END IF;
    END;
    RAISE NOTICE 'PASS 2: immutable original pending envelope enforced.';

    BEGIN
      UPDATE public.incident_accident_attachment_submissions SET state='COMPLETED',response_status=201,
        response_payload=jsonb_build_object('attachmentId',journal.attachment_id,'incidentId',incident,'incidentVersion',2)
      WHERE submission_id=submission;
      RAISE EXCEPTION 'FAIL: completion without attachment was accepted.';
    EXCEPTION WHEN check_violation THEN
      IF SQLERRM<>'Completed journal requires its attachment in the same transaction.' THEN RAISE; END IF;
    END;
    RAISE NOTICE 'PASS 3: completed receipt without attachment rejected.';

    BEGIN
      INSERT INTO public.incident_accident_attachments(id,submission_id,incident_id,namespace_id,created_by_officer_id,
        caption,mime_type,byte_length,sha256_hex,pixel_width,pixel_height,previous_incident_version,change_reason)
      SELECT attachment_id,submission_id,incident_id,namespace_id,officer_id,caption,mime_type,
        byte_length+1,sha256_hex,pixel_width,pixel_height,expected_incident_version,change_reason
      FROM public.incident_accident_attachment_submissions WHERE submission_id=submission;
      RAISE EXCEPTION 'FAIL: mismatched attachment metadata was accepted.';
    EXCEPTION WHEN check_violation THEN
      IF SQLERRM<>'Photo metadata must match the immutable PENDING journal envelope.' THEN RAISE; END IF;
    END;
    RAISE NOTICE 'PASS 4: attachment metadata mismatch rejected.';

    BEGIN
      INSERT INTO public.incident_accident_attachments(id,submission_id,incident_id,namespace_id,created_by_officer_id,
        caption,mime_type,byte_length,sha256_hex,pixel_width,pixel_height,previous_incident_version,change_reason)
      SELECT attachment_id,submission_id,incident_id,namespace_id,officer_id,caption,mime_type,
        byte_length,sha256_hex,pixel_width,pixel_height,expected_incident_version,change_reason
      FROM public.incident_accident_attachment_submissions WHERE submission_id=submission;
      -- Force commit-time checks now while still inside this rollback subtransaction.
      SET CONSTRAINTS public.photo_submission_completion_check,public.photo_attachment_completion_check IMMEDIATE;
      RAISE EXCEPTION 'FAIL: attachment could commit while its journal remained PENDING.';
    EXCEPTION WHEN check_violation THEN
      IF SQLERRM<>'PENDING/FAILED journal cannot commit with an attachment. Finalize atomically.' THEN RAISE; END IF;
    END;
    SET CONSTRAINTS public.photo_submission_completion_check,public.photo_attachment_completion_check DEFERRED;
    IF (SELECT row_version FROM public.incidents WHERE id=incident)<>1
       OR EXISTS (SELECT 1 FROM public.incident_accident_attachments WHERE incident_id=incident)
       OR EXISTS (SELECT 1 FROM public.incident_accident_attachment_history WHERE incident_id=incident) THEN
      RAISE EXCEPTION 'FAIL: deferred rejection did not roll back attachment/history/parent changes.';
    END IF;
    RAISE NOTICE 'PASS 5: incomplete finalization rejected; attachment/history and version bump rolled back.';

    -- Proper atomic finalization: parent FIRST (already locked by this test),
    -- then journal, attachment insert, original 201 receipt, deferred checks.
    PERFORM 1 FROM public.incident_accident_attachment_submissions WHERE submission_id=submission FOR UPDATE;
    INSERT INTO public.incident_accident_attachments(id,submission_id,incident_id,namespace_id,created_by_officer_id,
      caption,mime_type,byte_length,sha256_hex,pixel_width,pixel_height,previous_incident_version,change_reason)
    SELECT attachment_id,submission_id,incident_id,namespace_id,officer_id,caption,mime_type,
      byte_length,sha256_hex,pixel_width,pixel_height,expected_incident_version,change_reason
    FROM public.incident_accident_attachment_submissions WHERE submission_id=submission RETURNING * INTO added;
    UPDATE public.incident_accident_attachment_submissions SET state='COMPLETED',response_status=201,
      response_payload=jsonb_build_object('attachmentId',added.id,'incidentId',incident,'incidentVersion',added.incident_version)
    WHERE submission_id=submission;
    SET CONSTRAINTS public.photo_submission_completion_check,public.photo_attachment_completion_check IMMEDIATE;
    SET CONSTRAINTS public.photo_submission_completion_check,public.photo_attachment_completion_check DEFERRED;
    SELECT to_jsonb(i) INTO current_parent FROM public.incidents i WHERE id=incident;
    SELECT COUNT(*) INTO row_count FROM public.incident_accident_attachment_history WHERE attachment_id=added.id;
    IF added.file_extension<>'png' OR added.previous_incident_version<>1 OR added.incident_version<>2
       OR (current_parent->>'row_version')::INTEGER<>2
       OR current_parent->>'updated_by_officer_id' IS DISTINCT FROM actor::TEXT
       OR (current_parent-safe_parent_fields) IS DISTINCT FROM (original_parent-safe_parent_fields)
       OR row_count<>1 OR NOT EXISTS (
         SELECT 1 FROM public.incident_accident_attachment_history WHERE attachment_id=added.id
           AND incident_id=incident AND edited_by_officer_id=actor AND event_type='ACCIDENT_PHOTO_ADDED'
           AND previous_version=1 AND new_version=2 AND before_data='{}'::JSONB
           AND after_data=to_jsonb(added)
       ) OR NOT EXISTS (
         SELECT 1 FROM public.incident_accident_attachment_submissions WHERE submission_id=submission
           AND state='COMPLETED' AND response_status=201 AND failure_code IS NULL AND finished_at IS NOT NULL
           AND response_payload->>'attachmentId'=added.id::TEXT
           AND response_payload->>'incidentVersion'='2'
       ) THEN
      RAISE EXCEPTION 'FAIL: atomic completion, generated suffix, single version/history or original report preservation is incorrect.';
    END IF;
    RAISE NOTICE 'PASS 6: atomic completion/201 receipt accepted; PNG suffix, parent 1-to-2, one exact history, original report unchanged.';

    BEGIN
      UPDATE public.incident_accident_attachment_submissions
        SET response_payload=response_payload||jsonb_build_object('syntheticChange',true) WHERE submission_id=submission;
      RAISE EXCEPTION 'FAIL: completed original receipt was mutable.';
    EXCEPTION WHEN check_violation THEN
      IF SQLERRM<>'Only PENDING-to-COMPLETED/FAILED transitions are allowed; terminal receipts are immutable.' THEN RAISE; END IF;
    END;
    RAISE NOTICE 'PASS 7: completed original receipt is immutable.';

    BEGIN
      UPDATE public.incident_accident_attachments SET caption='Synthetic changed caption' WHERE id=added.id;
      RAISE EXCEPTION 'FAIL: added photo caption was mutable.';
    EXCEPTION WHEN check_violation THEN
      IF SQLERRM<>'Added photo metadata/caption cannot be changed or deleted in this first version.' THEN RAISE; END IF;
    END;
    RAISE NOTICE 'PASS 8: added photo metadata/caption update rejected.';

    BEGIN
      DELETE FROM public.incident_accident_attachments WHERE id=added.id;
      RAISE EXCEPTION 'FAIL: added photo deletion was accepted.';
    EXCEPTION WHEN check_violation THEN
      IF SQLERRM<>'Added photo metadata/caption cannot be changed or deleted in this first version.' THEN RAISE; END IF;
    END;
    RAISE NOTICE 'PASS 9: added photo deletion rejected.';

    INSERT INTO public.incident_accident_attachment_submissions(submission_id,officer_id,incident_id,
      namespace_id,expected_incident_version,change_reason,caption,mime_type,byte_length,sha256_hex,pixel_width,pixel_height)
    VALUES(failed_submission,actor,incident,ns,2,'Synthetic failed photo request',NULL,'image/jpeg',64,repeat('b',64),1,1);
    UPDATE public.incident_accident_attachment_submissions SET state='FAILED',response_status=503,
      response_payload=jsonb_build_object('error','Synthetic storage failure'),failure_code='SYNTHETIC_STORAGE_FAILURE'
    WHERE submission_id=failed_submission;
    SET CONSTRAINTS public.photo_submission_completion_check,public.photo_attachment_completion_check IMMEDIATE;
    SET CONSTRAINTS public.photo_submission_completion_check,public.photo_attachment_completion_check DEFERRED;
    BEGIN
      UPDATE public.incident_accident_attachment_submissions SET state='PENDING',response_status=NULL,
        response_payload=NULL,failure_code=NULL,finished_at=NULL WHERE submission_id=failed_submission;
      RAISE EXCEPTION 'FAIL: failed terminal receipt could be reset.';
    EXCEPTION WHEN check_violation THEN
      IF SQLERRM<>'Only PENDING-to-COMPLETED/FAILED transitions are allowed; terminal receipts are immutable.' THEN RAISE; END IF;
    END;
    IF (SELECT row_version FROM public.incidents WHERE id=incident)<>2
       OR (SELECT COUNT(*) FROM public.incident_accident_attachments WHERE incident_id=incident)<>1
       OR (SELECT COUNT(*) FROM public.incident_accident_attachment_history WHERE incident_id=incident)<>1
       OR NOT EXISTS (SELECT 1 FROM public.incident_accident_attachment_submissions
         WHERE submission_id=failed_submission AND state='FAILED' AND finished_at IS NOT NULL)
       OR EXISTS (SELECT 1 FROM public.incident_accident_attachments WHERE submission_id=failed_submission) THEN
      RAISE EXCEPTION 'FAIL: failed attempt changed completed records/version or its terminal receipt is incorrect.';
    END IF;
    RAISE NOTICE 'PASS 10: FAILED receipt is terminal; no attachment/history or parent bump for failed attempt.';

    -- Controlled success signal rolls back ALL fixtures in this inner block.
    RAISE EXCEPTION 'CONTROLLED_PHOTO_METADATA_TEST_ROLLBACK' USING ERRCODE='P0101';
  EXCEPTION WHEN SQLSTATE 'P0101' THEN
    IF SQLERRM<>'CONTROLLED_PHOTO_METADATA_TEST_ROLLBACK' THEN RAISE; END IF;
  END;

  IF (SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::JSONB) FROM public.incidents i)
       IS DISTINCT FROM baseline_incidents
     OR (SELECT to_jsonb(n) FROM public.accident_evidence_storage_namespace n) IS DISTINCT FROM baseline_namespace
     OR (SELECT COUNT(*) FROM public.incident_accident_scenes)<>baseline_scene_count
     OR (SELECT COUNT(*) FROM public.incident_accident_history)<>baseline_scene_history
     OR (SELECT COUNT(*) FROM public.incident_accident_submissions)<>baseline_scene_submissions
     OR (SELECT COUNT(*) FROM public.incident_accident_attachments)<>0
     OR (SELECT COUNT(*) FROM public.incident_accident_attachment_history)<>0
     OR (SELECT COUNT(*) FROM public.incident_accident_attachment_submissions)<>0 THEN
    RAISE EXCEPTION 'FAIL: controlled rollback did not restore baseline incident/namespace snapshots and storage counts.';
  END IF;
  RAISE NOTICE 'PASS 11: controlled rollback restored baseline incidents/namespace, scene counts and empty photo tables.';
  RAISE NOTICE 'ALL 11 PHOTO METADATA ROLLBACK CHECKS PASSED; OUTER TRANSACTION WILL ROLL BACK.';
END;
$test$;

ROLLBACK;

-- Read-only after outer rollback; zero photo metadata remains.
SELECT current_database() AS database_name,
  (SELECT COUNT(*) FROM public.incident_accident_attachments) AS attachments,
  (SELECT COUNT(*) FROM public.incident_accident_attachment_history) AS attachment_history,
  (SELECT COUNT(*) FROM public.incident_accident_attachment_submissions) AS attachment_submissions;
