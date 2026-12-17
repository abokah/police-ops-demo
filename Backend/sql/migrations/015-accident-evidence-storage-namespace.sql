-- NEW: Backend/sql/migrations/015_accident_evidence_storage_namespace.sql
-- ISOLATED TEST ONLY: police_app_rebuild_012_test. Never run on working data.
-- Execute this ENTIRE file once in that database; do not run selected fragments.
-- If this filename already exists locally, stop; do not overwrite another migration.
-- If execution fails, stop and review. Do not drop/recreate objects or rerun blindly.
-- If the Query Tool remains in an aborted transaction, ROLLBACK before diagnostics.
--
-- Adds one stable, random namespace identity for future private evidence binding.
-- Does NOT bind the folder yet, create files, enable uploads, change incident/scene
-- versions, modify existing application rows, or create attachment metadata tables.
-- Future binding must compare this identity with a private exclusively-created
-- manifest AFTER actual database/path/ACL verification; never auto-rebind a mismatch.
-- Namespace UUID is an identifier, NOT a credential or proof of authenticity.
-- Restores/clones preserve it: a copied database is not automatically a distinct
-- installation. Backup/restore/clone policy must coordinate files and metadata;
-- this identity alone cannot distinguish two clones carrying the same namespace.
-- This prototype scope/name guard is intentionally test-only. Production requires
-- a separate reviewed deployment/permissions/storage policy, not removal of checks.
-- Ordinary UPDATE/DELETE/TRUNCATE are blocked. Owners/superusers can bypass/change
-- these protections: they do NOT provide tamper-proof storage or privileged security.
-- Current prototype connects as an owner/superuser. Least-privilege rollout remains
-- pending; an eventual application role needs SELECT only on this namespace table.

BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '30s';

DO $preflight$
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Wrong database: namespace migration is isolated-test-only.';
  END IF;
  IF to_regclass('public.incidents') IS NULL
     OR to_regclass('public.officers') IS NULL
     OR to_regclass('public.incident_accident_scenes') IS NULL THEN
    RAISE EXCEPTION 'Required baseline and accident scene tables are missing. Stop and review.';
  END IF;
  IF to_regclass('public.accident_evidence_storage_namespace') IS NOT NULL
     OR to_regprocedure('public.guard_accident_evidence_storage_namespace()') IS NOT NULL THEN
    RAISE EXCEPTION 'Namespace objects already exist. No replacement or reinitialization is allowed.';
  END IF;
  IF to_regprocedure('pg_catalog.gen_random_uuid()') IS NULL THEN
    RAISE EXCEPTION 'Required PostgreSQL UUID generation is unavailable. Stop and review.';
  END IF;
END;
$preflight$;

CREATE TABLE public.accident_evidence_storage_namespace (
  singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (singleton),
  namespace_id UUID NOT NULL UNIQUE DEFAULT pg_catalog.gen_random_uuid()
    CHECK (namespace_id <> '00000000-0000-0000-0000-000000000000'::UUID),
  deployment_scope TEXT NOT NULL DEFAULT 'ISOLATED_TEST'
    CHECK (deployment_scope = 'ISOLATED_TEST'),
  database_name_at_creation TEXT NOT NULL DEFAULT current_database()
    CHECK (database_name_at_creation = 'police_app_rebuild_012_test'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
    CHECK (isfinite(created_at))
);

-- No public mutation/read grant. Explicit application SELECT grants, if needed,
-- belong to a separately reviewed least-privilege role setup. Owner access remains.
REVOKE ALL ON TABLE public.accident_evidence_storage_namespace FROM PUBLIC;

CREATE FUNCTION public.guard_accident_evidence_storage_namespace()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $namespace_guard$
BEGIN
  RAISE EXCEPTION USING
    ERRCODE = '55000',
    MESSAGE = 'Evidence storage namespace is immutable. Stop and review storage/restore policy.';
  RETURN NULL;
END;
$namespace_guard$;

REVOKE ALL ON FUNCTION public.guard_accident_evidence_storage_namespace() FROM PUBLIC;

CREATE TRIGGER accident_evidence_namespace_no_update_delete
  BEFORE UPDATE OR DELETE ON public.accident_evidence_storage_namespace
  FOR EACH ROW EXECUTE FUNCTION public.guard_accident_evidence_storage_namespace();

CREATE TRIGGER accident_evidence_namespace_no_truncate
  BEFORE TRUNCATE ON public.accident_evidence_storage_namespace
  FOR EACH STATEMENT EXECUTE FUNCTION public.guard_accident_evidence_storage_namespace();

-- Only new metadata is inserted. Single TRUE primary key + CHECK forbids a second
-- row; no conflict-ignore/upsert is used to conceal an existing installation.
INSERT INTO public.accident_evidence_storage_namespace(singleton) VALUES (TRUE);

COMMENT ON TABLE public.accident_evidence_storage_namespace IS
  'Immutable singleton identity for isolated-test private evidence binding. Not yet a filesystem binding, credential, or tamper-proof security boundary. Restores/clones preserve the UUID.';
COMMENT ON COLUMN public.accident_evidence_storage_namespace.database_name_at_creation IS
  'Creation-time label only. Future storage must still query current_database() and validate scope, namespace manifest, paths and Windows ACLs before use.';

DO $verify$
BEGIN
  IF (SELECT COUNT(*) FROM public.accident_evidence_storage_namespace) <> 1 THEN
    RAISE EXCEPTION 'Namespace installation did not produce exactly one row.';
  END IF;
END;
$verify$;

COMMIT;

-- Read-only post-install checks. No private path or namespace UUID is printed.
SELECT current_database() AS database_name,
       COUNT(*) AS namespace_rows,
       COUNT(*) FILTER (
         WHERE singleton
           AND deployment_scope = 'ISOLATED_TEST'
           AND database_name_at_creation = 'police_app_rebuild_012_test'
           AND namespace_id <> '00000000-0000-0000-0000-000000000000'::UUID
       ) AS valid_test_namespace_rows
FROM public.accident_evidence_storage_namespace;

SELECT tgname AS trigger_name, tgenabled AS enabled
FROM pg_catalog.pg_trigger
WHERE tgrelid = 'public.accident_evidence_storage_namespace'::regclass
  AND NOT tgisinternal
ORDER BY tgname;
