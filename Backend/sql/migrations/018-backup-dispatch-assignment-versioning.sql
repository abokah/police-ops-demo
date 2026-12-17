-- 018-backup-dispatch-assignment-versioning.sql
-- DRAFT: REVIEW AND EXPLICITLY APPROVE BEFORE EXECUTION.
-- ISOLATED TEST DATABASE ONLY: police_app_rebuild_012_test.
-- Adds ONE empty table and TWO indexes. No seeds or request backfill.
-- Does NOT update existing request status, assignment, ETA, coordinates,
-- receipts, notes, citizen help, alerts, acknowledgements or private files.
-- Does NOT alter the existing request, officer or unit tables or triggers.
-- No normal or synthetic request is submitted by this migration.
--
-- Stop backend and other test database writers before installation; keep them
-- stopped until the coordinated backend/mobile implementation is ready.
-- Migration 017 must already be installed. Never rerun this migration after
-- success. An existing object is a refusal, not permission to replace it.
--
-- This is CURRENT dispatch state, not immutable history. Parent backup request
-- remains authoritative for status. Status-only metadata can exist WITHOUT an
-- assignment: acknowledging a request must never invent a unit, ETA or movement.
-- Version zero means no new dispatch metadata row; first coordinated API write
-- creates version one. Every subsequent assignment/status write must advance it.
--
-- Mandatory API work, NOT implemented by this SQL:
-- * require/recheck current ADMIN within the write transaction;
-- * lock the parent request and metadata, compare expected status AND version;
-- * validate selected officer/current active unit, bounds and reason;
-- * enforce the allowed next status; never bypass via the old update endpoint;
-- * prevent changes after CLOSED, stale writes and blind automatic retries;
-- * do not infer officer duty, availability or membership from directory presence;
-- * explicitly review legacy free-text units rather than silently map their names;
-- * retain legacy request time semantics; new metadata uses TIMESTAMPTZ;
-- * status writes must not silently reset ETA or generate responder coordinates;
-- * authorize requester/admin reads and keep synthetic coordinates non-operational.
--
-- The following installation commands have NOT been run against the user's DB.

BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '15s';

DO $preflight$
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Backup dispatch migration requires police_app_rebuild_012_test.';
  END IF;

  IF to_regclass('public.backup_requests') IS NULL
     OR to_regclass('public.backup_request_submissions') IS NULL
     OR to_regclass('public.officers') IS NULL
     OR to_regclass('public.dispatch_units') IS NULL
     OR to_regclass('public.help_request_dispatch') IS NULL
     OR to_regclass('public.dispatch_request_alerts') IS NULL
     OR to_regclass('public.dispatch_alert_acknowledgements') IS NULL THEN
    RAISE EXCEPTION 'Required existing backup/receipt/directory or migration 017 objects unavailable.';
  END IF;

  IF to_regclass('public.backup_request_dispatch') IS NOT NULL
     OR to_regclass('public.backup_dispatch_officer_idx') IS NOT NULL
     OR to_regclass('public.backup_dispatch_unit_idx') IS NOT NULL THEN
    RAISE EXCEPTION 'Backup dispatch migration objects already exist. Inspect; do not rerun or overwrite.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    WHERE t.tgrelid = to_regclass('public.backup_requests')
      AND t.tgname = 'backup_request_dispatch_alert'
      AND NOT t.tgisinternal
      AND t.tgenabled = 'O'
      AND t.tgfoid = to_regprocedure('public.capture_dispatch_request_alert()')
  ) THEN
    RAISE EXCEPTION 'Expected enabled migration 017 backup alert trigger unavailable.';
  END IF;
END
$preflight$;

CREATE TABLE public.backup_request_dispatch (
  request_id UUID PRIMARY KEY
    REFERENCES public.backup_requests(id) ON DELETE RESTRICT,
  assigned_officer_id UUID
    REFERENCES public.officers(id) ON DELETE RESTRICT,
  assigned_unit_id UUID
    REFERENCES public.dispatch_units(id) ON DELETE RESTRICT,
  assigned_at TIMESTAMPTZ,
  eta_minutes INTEGER CHECK (eta_minutes BETWEEN 0 AND 1440),
  eta_recorded_at TIMESTAMPTZ,
  change_reason TEXT NOT NULL
    CHECK (change_reason = btrim(change_reason)
      AND char_length(change_reason) BETWEEN 5 AND 2000),
  updated_by_officer_id UUID NOT NULL
    REFERENCES public.officers(id) ON DELETE RESTRICT,
  version INTEGER NOT NULL DEFAULT 1
    CHECK (version BETWEEN 1 AND 2147483646),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT backup_dispatch_eta_pair
    CHECK ((eta_minutes IS NULL) = (eta_recorded_at IS NULL)),
  CONSTRAINT backup_dispatch_assignment_metadata
    CHECK (
      (assigned_officer_id IS NULL AND assigned_unit_id IS NULL
        AND assigned_at IS NULL AND eta_minutes IS NULL)
      OR
      ((assigned_officer_id IS NOT NULL OR assigned_unit_id IS NOT NULL)
        AND assigned_at IS NOT NULL)
    )
);

CREATE INDEX backup_dispatch_officer_idx
  ON public.backup_request_dispatch(assigned_officer_id)
  WHERE assigned_officer_id IS NOT NULL;
CREATE INDEX backup_dispatch_unit_idx
  ON public.backup_request_dispatch(assigned_unit_id)
  WHERE assigned_unit_id IS NOT NULL;

COMMENT ON TABLE public.backup_request_dispatch IS
  'Current backup assignment and shared assignment/status revision only, not immutable history or an availability assertion. Parent backup_requests.status is authoritative. API must lock parent and metadata, recheck current ADMIN, compare expected status and version, validate references and reason, and advance this version on every supported mutation. Direct legacy writes do not automatically advance it; retire or replace those API paths before use.';
COMMENT ON COLUMN public.backup_request_dispatch.assigned_at IS
  'Time the current assignment was explicitly recorded. NULL with both assignee IDs NULL represents no new recorded assignment, including a status-only revision. Does not claim dispatch acceptance or movement.';
COMMENT ON COLUMN public.backup_request_dispatch.eta_minutes IS
  'Manually recorded estimate relative to eta_recorded_at, not guaranteed arrival. NULL means no new ETA recorded; zero is explicit. Status progression alone must not overwrite or re-anchor it.';
COMMENT ON COLUMN public.backup_request_dispatch.change_reason IS
  'Reason for latest supported assignment/status change only; prior reasons are not retained here. Internal admin metadata, not automatically disclosed in requester views.';
COMMENT ON COLUMN public.backup_request_dispatch.version IS
  'Shared optimistic revision for coordinated API assignment/status writes. No row means expected version zero; first supported write creates one. This table alone does not detect or prevent out-of-band SQL or old API mutations.';

COMMIT;

-- Post-install metadata/count summary only; no identities or request contents.
SELECT
  current_database() AS database_name,
  to_regclass('public.backup_request_dispatch') IS NOT NULL
    AS backup_dispatch_created,
  to_regclass('public.backup_dispatch_officer_idx') IS NOT NULL
    AS officer_index_created,
  to_regclass('public.backup_dispatch_unit_idx') IS NOT NULL
    AS unit_index_created,
  (SELECT count(*) FROM public.backup_request_dispatch)
    AS initial_dispatch_rows,
  (SELECT count(*) FROM pg_constraint
    WHERE conrelid = 'public.backup_request_dispatch'::regclass
      AND contype = 'f' AND convalidated)
    AS validated_foreign_keys,
  (SELECT count(*) FROM pg_trigger
    WHERE tgrelid = 'public.backup_requests'::regclass
      AND tgname = 'backup_request_dispatch_alert'
      AND NOT tgisinternal AND tgenabled = 'O')
    AS enabled_existing_backup_alert_triggers;
