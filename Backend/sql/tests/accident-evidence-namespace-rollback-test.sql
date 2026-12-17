-- Accident Evidence Namespace Rollback Test
-- NOT a migration. Execute the ENTIRE script in police_app_rebuild_012_test only.
-- Requires applied migration 015. Never COMMIT this test or execute fragments.
-- Tests ordinary SQL guards and singleton constraints, not privileged attackers,
-- filesystem ACLs, namespace manifests, uploads, API authorization or recovery.
-- Locks only the namespace table briefly; no incident/scene/file operations.
-- Expected SQL errors are caught in subtransactions; all test work is rolled back.
-- If any unexpected error occurs, STOP; run ROLLBACK; in the same Query Tool
-- if needed to clear its transaction, and report the first error. Do not disable
-- triggers or drop/recreate the namespace. No UUID/private paths are printed.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $preflight$
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Wrong database: namespace tests are isolated-test-only.';
  END IF;
  IF current_setting('session_replication_role') <> 'origin' THEN
    RAISE EXCEPTION 'Normal origin trigger execution is required. Stop and review.';
  END IF;
  IF to_regclass('public.accident_evidence_storage_namespace') IS NULL THEN
    RAISE EXCEPTION 'Namespace migration 015 is missing.';
  END IF;
  IF (SELECT COUNT(*) FROM pg_catalog.pg_trigger
      WHERE tgrelid = 'public.accident_evidence_storage_namespace'::regclass
        AND NOT tgisinternal AND tgenabled = 'O'
        AND tgname IN ('accident_evidence_namespace_no_update_delete',
                       'accident_evidence_namespace_no_truncate')) <> 2 THEN
    RAISE EXCEPTION 'Expected enabled namespace guards are missing. Stop and review.';
  END IF;
END;
$preflight$;

-- Prevent concurrent namespace changes from invalidating snapshot comparisons.
LOCK TABLE public.accident_evidence_storage_namespace IN ACCESS EXCLUSIVE MODE;

DO $test$
DECLARE
  before_snapshot JSONB;
  after_snapshot JSONB;
  operation TEXT;
  label TEXT;
  test_number INTEGER := 0;
  row_count BIGINT;
  expected_guard_message CONSTANT TEXT :=
    'Evidence storage namespace is immutable. Stop and review storage/restore policy.';
BEGIN
  SELECT COUNT(*) INTO row_count FROM public.accident_evidence_storage_namespace;
  IF row_count <> 1 THEN RAISE EXCEPTION 'Precondition failed: exactly one namespace row is required.'; END IF;
  SELECT to_jsonb(n) INTO before_snapshot FROM public.accident_evidence_storage_namespace n;
  IF before_snapshot->>'deployment_scope' <> 'ISOLATED_TEST'
     OR before_snapshot->>'database_name_at_creation' <> current_database()
     OR before_snapshot->>'singleton' <> 'true' THEN
    RAISE EXCEPTION 'Precondition failed: namespace scope is not the expected isolated test.';
  END IF;

  FOREACH operation IN ARRAY ARRAY[
    'UPDATE public.accident_evidence_storage_namespace SET namespace_id = pg_catalog.gen_random_uuid() WHERE singleton',
    'DELETE FROM public.accident_evidence_storage_namespace WHERE singleton',
    'TRUNCATE TABLE public.accident_evidence_storage_namespace'
  ] LOOP
    test_number := test_number + 1;
    label := CASE test_number WHEN 1 THEN 'UPDATE' WHEN 2 THEN 'DELETE' ELSE 'TRUNCATE' END;
    BEGIN
      EXECUTE operation; -- Fixed source statements only; never caller input.
      RAISE EXCEPTION 'TEST FAILED: namespace % was allowed.', label;
    EXCEPTION WHEN SQLSTATE '55000' THEN
      IF SQLERRM <> expected_guard_message THEN
        RAISE EXCEPTION 'TEST FAILED: unexpected guard message for %.', label;
      END IF;
    END;
    RAISE NOTICE 'PASS %: namespace % blocked by expected immutable guard (55000).', test_number, label;
  END LOOP;

  BEGIN
    INSERT INTO public.accident_evidence_storage_namespace(singleton) VALUES (TRUE);
    RAISE EXCEPTION 'TEST FAILED: second namespace row was allowed.';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;
  RAISE NOTICE 'PASS 4: duplicate TRUE singleton rejected (23505).';

  BEGIN
    INSERT INTO public.accident_evidence_storage_namespace(singleton) VALUES (FALSE);
    RAISE EXCEPTION 'TEST FAILED: FALSE singleton was allowed.';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
  RAISE NOTICE 'PASS 5: FALSE singleton rejected (23514).';

  BEGIN
    INSERT INTO public.accident_evidence_storage_namespace(singleton) VALUES (NULL);
    RAISE EXCEPTION 'TEST FAILED: NULL singleton was allowed.';
  EXCEPTION WHEN not_null_violation THEN
    NULL;
  END;
  RAISE NOTICE 'PASS 6: NULL singleton rejected (23502).';

  SELECT COUNT(*) INTO row_count FROM public.accident_evidence_storage_namespace;
  IF row_count <> 1 THEN RAISE EXCEPTION 'TEST FAILED: namespace row count changed.'; END IF;
  SELECT to_jsonb(n) INTO after_snapshot FROM public.accident_evidence_storage_namespace n;
  IF after_snapshot IS DISTINCT FROM before_snapshot THEN
    RAISE EXCEPTION 'TEST FAILED: original namespace snapshot changed.';
  END IF;
  RAISE NOTICE 'PASS 7: exactly one namespace row remains; full original snapshot unchanged.';
  RAISE NOTICE 'ALL 7 NAMESPACE GUARD CHECKS PASSED; TRANSACTION WILL ROLL BACK.';
END;
$test$;

ROLLBACK;

-- Read-only confirmation after rollback. No identity UUID is displayed.
SELECT current_database() AS database_name,
       COUNT(*) AS namespace_rows,
       COUNT(*) FILTER (
         WHERE singleton
           AND deployment_scope = 'ISOLATED_TEST'
           AND database_name_at_creation = 'police_app_rebuild_012_test'
           AND namespace_id <> '00000000-0000-0000-0000-000000000000'::UUID
       ) AS valid_test_namespace_rows
FROM public.accident_evidence_storage_namespace;
