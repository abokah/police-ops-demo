-- Save in your project as:
-- Backend/sql/migrations/009_incident_assignments_and_edit_history.sql
-- Run once in pgAdmin Query Tool against your development police_app database.
-- Prerequisite: migrations through 008 have been applied.
-- This migration adds storage only; backend authorization and editing routes
-- must be updated separately before assignment access or editing locks work.
-- Do not delete historical assignments when revoking access.

BEGIN;

-- Fail early if the version migration is missing.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'incidents'
      AND column_name = 'row_version'
  ) THEN
    RAISE EXCEPTION 'Apply migration 008 (incident version) before migration 009.';
  END IF;
END;
$$;

CREATE TABLE public.incident_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id),
  officer_id UUID NOT NULL REFERENCES public.officers(id),
  assigned_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  assignment_reason TEXT NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_by_officer_id UUID REFERENCES public.officers(id),
  revocation_reason TEXT,
  revoked_at TIMESTAMPTZ,

  CONSTRAINT incident_assignment_reason_length CHECK (
    char_length(btrim(assignment_reason)) BETWEEN 5 AND 2000
  ),
  CONSTRAINT incident_assignment_revocation_consistent CHECK (
    (
      revoked_at IS NULL
      AND revoked_by_officer_id IS NULL
      AND revocation_reason IS NULL
    )
    OR
    (
      revoked_at IS NOT NULL
      AND revoked_by_officer_id IS NOT NULL
      AND revocation_reason IS NOT NULL
      AND char_length(btrim(revocation_reason)) BETWEEN 5 AND 2000
      AND revoked_at >= assigned_at
    )
  )
);

-- An incident can have multiple assigned officers, but each officer may
-- have only one active assignment to that incident. A later reassignment
-- inserts a new row; it does not overwrite the revoked assignment.
CREATE UNIQUE INDEX incident_assignments_one_active_officer
  ON public.incident_assignments (incident_id, officer_id)
  WHERE revoked_at IS NULL;

CREATE INDEX incident_assignments_active_officer_lookup
  ON public.incident_assignments (officer_id, incident_id)
  WHERE revoked_at IS NULL;

CREATE INDEX incident_assignments_history_lookup
  ON public.incident_assignments (incident_id, assigned_at, id);

-- Incident status/reopening history stays in incident_status_history.
-- This new table is for detail and linked-person edits. The future routes
-- must insert history in the SAME transaction as the edit/version increase.
-- before_data and after_data should contain changed fields only, not tokens,
-- passwords, or full citizen/person records.
CREATE TABLE public.incident_edit_history (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  incident_id UUID NOT NULL REFERENCES public.incidents(id),
  edited_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  change_type TEXT NOT NULL,
  linked_party_id UUID,
  change_reason TEXT NOT NULL,
  previous_version INTEGER NOT NULL,
  new_version INTEGER NOT NULL,
  before_data JSONB NOT NULL,
  after_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT incident_edit_change_type CHECK (
    change_type IN (
      'DETAILS_UPDATED',
      'PARTY_ADDED',
      'PARTY_UPDATED',
      'PARTY_REMOVED'
    )
  ),
  CONSTRAINT incident_edit_reason_length CHECK (
    char_length(btrim(change_reason)) BETWEEN 5 AND 2000
  ),
  CONSTRAINT incident_edit_version_step CHECK (
    previous_version > 0 AND new_version = previous_version + 1
  ),
  CONSTRAINT incident_edit_data_objects CHECK (
    jsonb_typeof(before_data) = 'object'
    AND jsonb_typeof(after_data) = 'object'
  ),
  CONSTRAINT incident_edit_party_reference CHECK (
    (change_type = 'DETAILS_UPDATED' AND linked_party_id IS NULL)
    OR
    (change_type IN ('PARTY_ADDED', 'PARTY_UPDATED', 'PARTY_REMOVED')
     AND linked_party_id IS NOT NULL)
  ),
  CONSTRAINT incident_edit_unique_version UNIQUE (incident_id, new_version)
);

-- linked_party_id deliberately has no foreign key: a PARTY_REMOVED audit
-- record must survive deletion of the relationship from incident_parties.
CREATE INDEX incident_edit_history_incident_lookup
  ON public.incident_edit_history (incident_id, created_at, id);

COMMENT ON TABLE public.incident_assignments IS
  'Assignment lifecycle history. Active means revoked_at IS NULL. Backend must enforce admin-only assignment/revocation and preserve revoked rows.';

COMMENT ON TABLE public.incident_edit_history IS
  'Incident detail/party edit history. Backend must write transactionally and must not expose update/delete history endpoints. Not a tamper-proof evidence archive.';

COMMIT;

-- Verification only: both result values should be non-null table names.
SELECT
  to_regclass('public.incident_assignments') AS assignments_table,
  to_regclass('public.incident_edit_history') AS edit_history_table;
