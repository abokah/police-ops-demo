-- 017_help_dispatch_assignment_alerts.sql
-- DRAFT: review and obtain explicit approval BEFORE execution.
-- ISOLATED TEST DATABASE ONLY. Transactional schema/seed installation.
-- Four new tables, one trigger function, two AFTER INSERT triggers.
-- One explicitly synthetic unit; no real unit/officer assignment is implied.
-- Existing help/backup records are NOT backfilled as new alerts.
-- No request statuses, existing unit references, officers, evidence, citations,
-- payments, session settings outside this transaction, or private files change.
-- Stop other test DB writers/mobile sync before installation.
-- This migration does not implement API authorization, UI, polling, push delivery,
-- availability checking, unit membership, guaranteed ETA, or assignment history.
-- New ETA/assignment/alert times use TIMESTAMPTZ; legacy request times untouched.
-- Source SQL not yet executed/tested against the user's PostgreSQL instance.

BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '15s';

DO $preflight$
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Dispatch migration requires police_app_rebuild_012_test.';
  END IF;
  IF to_regclass('public.help_requests') IS NULL
     OR to_regclass('public.backup_requests') IS NULL
     OR to_regclass('public.officers') IS NULL THEN
    RAISE EXCEPTION 'Required existing request/officer tables unavailable.';
  END IF;
  IF to_regclass('public.dispatch_units') IS NOT NULL
     OR to_regclass('public.help_request_dispatch') IS NOT NULL
     OR to_regclass('public.dispatch_request_alerts') IS NOT NULL
     OR to_regclass('public.dispatch_alert_acknowledgements') IS NOT NULL
     OR to_regprocedure('public.capture_dispatch_request_alert()') IS NOT NULL THEN
    RAISE EXCEPTION 'Dispatch migration objects already exist. Inspect; do not rerun or overwrite.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid IN ('public.help_requests'::regclass, 'public.backup_requests'::regclass)
      AND tgname IN ('help_request_dispatch_alert', 'backup_request_dispatch_alert')
      AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Dispatch alert trigger name already exists. Inspect before proceeding.';
  END IF;
END
$preflight$;

-- Serialize installation against new request writes; short bounded wait only.
LOCK TABLE public.help_requests, public.backup_requests IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE public.dispatch_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_code TEXT NOT NULL UNIQUE
    CHECK (unit_code ~ '^[A-Z0-9][A-Z0-9_-]{1,39}$'),
  unit_name TEXT NOT NULL
    CHECK (unit_name = btrim(unit_name) AND char_length(unit_name) BETWEEN 3 AND 120),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.help_request_dispatch (
  request_id UUID PRIMARY KEY REFERENCES public.help_requests(id) ON DELETE RESTRICT,
  assigned_officer_id UUID REFERENCES public.officers(id) ON DELETE RESTRICT,
  assigned_unit_id UUID REFERENCES public.dispatch_units(id) ON DELETE RESTRICT,
  eta_minutes INTEGER CHECK (eta_minutes BETWEEN 0 AND 1440),
  assignment_reason TEXT NOT NULL
    CHECK (assignment_reason = btrim(assignment_reason)
      AND char_length(assignment_reason) BETWEEN 5 AND 2000),
  updated_by_officer_id UUID NOT NULL REFERENCES public.officers(id) ON DELETE RESTRICT,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version BETWEEN 1 AND 2147483646),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  eta_recorded_at TIMESTAMPTZ,
  CONSTRAINT help_dispatch_has_assignee
    CHECK (assigned_officer_id IS NOT NULL OR assigned_unit_id IS NOT NULL),
  CONSTRAINT help_dispatch_eta_pair
    CHECK ((eta_minutes IS NULL) = (eta_recorded_at IS NULL))
);
COMMENT ON TABLE public.help_request_dispatch IS
  'Current help assignment/ETA only, not an immutable assignment history or availability assertion. API must lock parent and recheck current admin role, current request status, assignee validity, and expected dispatch version before writes.';
COMMENT ON COLUMN public.help_request_dispatch.eta_minutes IS
  'Manually recorded estimate relative to eta_recorded_at, not a guaranteed arrival time. NULL means no ETA recorded; zero is an explicit estimate.';
COMMENT ON COLUMN public.help_request_dispatch.assigned_unit_id IS
  'References the new dispatch unit directory. Does not reinterpret the pre-existing unbound help_requests.assigned_unit_id field.';
CREATE INDEX help_dispatch_officer_idx ON public.help_request_dispatch(assigned_officer_id)
  WHERE assigned_officer_id IS NOT NULL;
CREATE INDEX help_dispatch_unit_idx ON public.help_request_dispatch(assigned_unit_id)
  WHERE assigned_unit_id IS NOT NULL;

CREATE TABLE public.dispatch_request_alerts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_kind TEXT NOT NULL CHECK (request_kind IN ('CITIZEN_HELP', 'OFFICER_BACKUP')),
  request_id UUID NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT dispatch_alert_source_unique UNIQUE (request_kind, request_id)
);
COMMENT ON TABLE public.dispatch_request_alerts IS
  'Transactional new-request events, not an external push-delivery log. Insert triggers run only for future successful request inserts; replaying an existing submission does not generate another event. Source IDs are polymorphic; APIs must join the correct current request table and authorize every read.';

CREATE TABLE public.dispatch_alert_acknowledgements (
  alert_id BIGINT NOT NULL REFERENCES public.dispatch_request_alerts(id) ON DELETE RESTRICT,
  officer_id UUID NOT NULL REFERENCES public.officers(id) ON DELETE RESTRICT,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (alert_id, officer_id)
);
CREATE INDEX dispatch_alert_ack_officer_idx
  ON public.dispatch_alert_acknowledgements(officer_id, alert_id);
COMMENT ON TABLE public.dispatch_alert_acknowledgements IS
  'Per-officer alert-seen acknowledgement. Not request acknowledgement, unit dispatch, ETA acceptance, or proof of service. API supplies current authenticated admin identity, never a caller-selected actor.';

CREATE FUNCTION public.capture_dispatch_request_alert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $capture$
DECLARE
  v_kind TEXT;
BEGIN
  IF TG_OP <> 'INSERT' OR TG_WHEN <> 'AFTER'
     OR TG_TABLE_SCHEMA <> 'public' THEN
    RAISE EXCEPTION 'Dispatch alert trigger scope invalid.';
  END IF;
  IF TG_TABLE_NAME = 'help_requests' THEN
    v_kind := 'CITIZEN_HELP';
  ELSIF TG_TABLE_NAME = 'backup_requests' THEN
    v_kind := 'OFFICER_BACKUP';
  ELSE
    RAISE EXCEPTION 'Dispatch alert source invalid.';
  END IF;
  INSERT INTO public.dispatch_request_alerts(request_kind, request_id)
  VALUES (v_kind, NEW.id);
  RETURN NEW;
END
$capture$;

CREATE TRIGGER help_request_dispatch_alert
AFTER INSERT ON public.help_requests
FOR EACH ROW EXECUTE FUNCTION public.capture_dispatch_request_alert();

CREATE TRIGGER backup_request_dispatch_alert
AFTER INSERT ON public.backup_requests
FOR EACH ROW EXECUTE FUNCTION public.capture_dispatch_request_alert();

INSERT INTO public.dispatch_units(unit_code, unit_name, active, is_demo)
VALUES ('DEMO-UNIT-01', 'Demo Response Unit 01 (showcase only)', TRUE, TRUE);

COMMIT;

-- Post-install schema summary only. No citizen/officer identities or requests.
SELECT
  current_database() AS database_name,
  to_regclass('public.dispatch_units') IS NOT NULL AS unit_directory_created,
  to_regclass('public.help_request_dispatch') IS NOT NULL AS help_dispatch_created,
  to_regclass('public.dispatch_request_alerts') IS NOT NULL AS alert_events_created,
  to_regclass('public.dispatch_alert_acknowledgements') IS NOT NULL AS alert_acknowledgements_created,
  (SELECT count(*) FROM pg_trigger
    WHERE NOT tgisinternal AND tgenabled = 'O'
      AND ((tgrelid = 'public.help_requests'::regclass AND tgname = 'help_request_dispatch_alert')
        OR (tgrelid = 'public.backup_requests'::regclass AND tgname = 'backup_request_dispatch_alert')))
    AS enabled_request_alert_triggers,
  (SELECT count(*) FROM public.dispatch_units WHERE unit_code = 'DEMO-UNIT-01' AND is_demo)
    AS synthetic_units_seeded;
