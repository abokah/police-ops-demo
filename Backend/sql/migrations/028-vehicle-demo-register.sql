-- 028-vehicle-demo-register.sql
-- DRAFT: isolated test database ONLY. Save first; do not run without review.
-- Initial scope: create/read synthetic vehicle records and immutable receipts.
-- NO official registry integration, ownership, stolen/wanted markers, insurance,
-- registration-validity decisions, incident links or traffic-stop changes.
-- No seeded vehicle/person/application rows. Existing replay contracts untouched.
-- New tables are create-only in this first increment. Corrections/edit history
-- require a separately reviewed extension; do not bypass these guards.
-- API MUST authenticate a current officer and set actor ID from auth, not body.
-- API MUST serialize submission references, authorize before receipt replay,
-- compare immutable normalized requests/actor, and commit vehicle + receipt in
-- ONE transaction. SQL actor IDs alone do not authenticate the caller.
-- Synthetic markers label intended usage; SQL cannot prove data is invented.
-- Plate uniqueness is only a prototype key inside a supplied country/jurisdiction.
-- It is NOT proof of vehicle identity, registration, ownership or authenticity.
-- Trim/uppercase only: spaces/punctuation are NOT removed or guessed equivalent.
-- Schema/table owners can bypass triggers. Not a tamper-proof audit system.
-- First rehearse transactionally and review backup/restore before installation.
-- Do not change the database guard to run against working/production data.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $$
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Vehicle demo migration requires the isolated test database.';
  END IF;
  IF current_setting('session_replication_role') <> 'origin' THEN
    RAISE EXCEPTION 'Normal trigger operation is required.';
  END IF;
  IF to_regclass('public.officers') IS NULL THEN
    RAISE EXCEPTION 'Expected officer baseline is missing.';
  END IF;
END;
$$;

-- Deliberately no IF NOT EXISTS: existing/incompatible objects must not be hidden.
CREATE TABLE public.vehicle_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_scope TEXT NOT NULL DEFAULT 'SYNTHETIC_DEMO'
    CHECK (record_scope = 'SYNTHETIC_DEMO'),
  registration_country_code TEXT NOT NULL
    CHECK (registration_country_code ~ '^[A-Z]{2}$'),
  registration_jurisdiction TEXT NOT NULL
    CHECK (char_length(registration_jurisdiction) BETWEEN 1 AND 100
      AND registration_jurisdiction = btrim(registration_jurisdiction)),
  registration_plate TEXT NOT NULL
    CHECK (char_length(registration_plate) BETWEEN 1 AND 50
      AND registration_plate = btrim(registration_plate)),
  jurisdiction_key TEXT GENERATED ALWAYS AS (upper(registration_jurisdiction)) STORED,
  plate_key TEXT GENERATED ALWAYS AS (upper(registration_plate)) STORED,
  make TEXT CHECK (make IS NULL OR
    (char_length(make) BETWEEN 1 AND 100 AND make = btrim(make))),
  model TEXT CHECK (model IS NULL OR
    (char_length(model) BETWEEN 1 AND 100 AND model = btrim(model))),
  color TEXT CHECK (color IS NULL OR
    (char_length(color) BETWEEN 1 AND 100 AND color = btrim(color))),
  model_year INTEGER CHECK (model_year BETWEEN 1886 AND 9999),
  vin_or_chassis_number TEXT CHECK (vin_or_chassis_number IS NULL OR
    (char_length(vin_or_chassis_number) BETWEEN 1 AND 100
      AND vin_or_chassis_number = btrim(vin_or_chassis_number))),
  creation_reason TEXT NOT NULL
    CHECK (char_length(creation_reason) BETWEEN 5 AND 2000
      AND creation_reason = btrim(creation_reason)),
  created_by_officer_id UUID NOT NULL REFERENCES public.officers(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT vehicle_demo_plate_scope_unique
    UNIQUE (registration_country_code, jurisdiction_key, plate_key)
);
CREATE INDEX vehicle_records_created_idx
  ON public.vehicle_records(created_at DESC, id DESC);

CREATE TABLE public.vehicle_record_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL UNIQUE REFERENCES public.vehicle_records(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL DEFAULT 'VEHICLE_CREATED' CHECK (event_type = 'VEHICLE_CREATED'),
  actor_officer_id UUID NOT NULL REFERENCES public.officers(id) ON DELETE RESTRICT,
  change_reason TEXT NOT NULL CHECK (char_length(btrim(change_reason)) BETWEEN 5 AND 2000),
  before_data JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (before_data = '{}'::jsonb),
  after_data JSONB NOT NULL CHECK (jsonb_typeof(after_data) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE TABLE public.vehicle_create_submissions (
  submission_id UUID PRIMARY KEY,
  officer_id UUID NOT NULL REFERENCES public.officers(id) ON DELETE RESTRICT,
  vehicle_id UUID NOT NULL UNIQUE REFERENCES public.vehicle_records(id) ON DELETE RESTRICT,
  operation TEXT NOT NULL DEFAULT 'CREATE_DEMO_VEHICLE'
    CHECK (operation = 'CREATE_DEMO_VEHICLE'),
  request_payload JSONB NOT NULL CHECK (jsonb_typeof(request_payload) = 'object'),
  result_payload JSONB NOT NULL CHECK (jsonb_typeof(result_payload) = 'object'),
  response_status INTEGER NOT NULL DEFAULT 201 CHECK (response_status = 201),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX vehicle_create_submissions_officer_idx
  ON public.vehicle_create_submissions(officer_id, created_at DESC, submission_id);

CREATE FUNCTION public.guard_vehicle_demo_insert() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE actor_role TEXT;
BEGIN
  IF current_database() <> 'police_app_rebuild_012_test' THEN
    RAISE EXCEPTION 'Vehicle demo writes are restricted to the isolated test database.' USING ERRCODE = '23514';
  END IF;
  SELECT role INTO actor_role FROM public.officers
    WHERE id = NEW.created_by_officer_id FOR SHARE;
  IF NOT FOUND OR actor_role IS NULL OR btrim(actor_role) = '' THEN
    RAISE EXCEPTION 'An existing officer is required.' USING ERRCODE = '23503';
  END IF;
  NEW.created_at := clock_timestamp();
  RETURN NEW;
END;
$$;
CREATE TRIGGER vehicle_demo_insert_guard
  BEFORE INSERT ON public.vehicle_records
  FOR EACH ROW EXECUTE FUNCTION public.guard_vehicle_demo_insert();

CREATE FUNCTION public.audit_vehicle_demo_insert() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  INSERT INTO public.vehicle_record_history
    (vehicle_id, actor_officer_id, change_reason, before_data, after_data)
  VALUES (NEW.id, NEW.created_by_officer_id, NEW.creation_reason, '{}'::jsonb, to_jsonb(NEW));
  RETURN NEW;
END;
$$;
CREATE TRIGGER vehicle_demo_insert_audit
  AFTER INSERT ON public.vehicle_records
  FOR EACH ROW EXECUTE FUNCTION public.audit_vehicle_demo_insert();

-- Guard history insertion as well as history mutation. The automatic history
-- row must equal the parent snapshot; the unique vehicle_id permits one event.
CREATE FUNCTION public.guard_vehicle_demo_history_insert() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE parent public.vehicle_records%ROWTYPE;
BEGIN
  SELECT * INTO parent FROM public.vehicle_records WHERE id = NEW.vehicle_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vehicle record not found.' USING ERRCODE = '23503';
  END IF;
  IF NEW.actor_officer_id IS DISTINCT FROM parent.created_by_officer_id
    OR NEW.change_reason IS DISTINCT FROM parent.creation_reason
    OR NEW.after_data IS DISTINCT FROM to_jsonb(parent) THEN
    RAISE EXCEPTION 'Vehicle creation history must match the original record.' USING ERRCODE = '23514';
  END IF;
  NEW.created_at := clock_timestamp();
  RETURN NEW;
END;
$$;
CREATE TRIGGER vehicle_demo_history_insert_guard
  BEFORE INSERT ON public.vehicle_record_history
  FOR EACH ROW EXECUTE FUNCTION public.guard_vehicle_demo_history_insert();

-- Receipt equality is checked here; request normalization and same-reference
-- conflict/replay handling remain mandatory in the authenticated API.
CREATE FUNCTION public.guard_vehicle_demo_receipt_insert() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE parent public.vehicle_records%ROWTYPE;
BEGIN
  SELECT * INTO parent FROM public.vehicle_records WHERE id = NEW.vehicle_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vehicle record not found.' USING ERRCODE = '23503';
  END IF;
  IF NEW.officer_id IS DISTINCT FROM parent.created_by_officer_id
    OR NEW.result_payload IS DISTINCT FROM to_jsonb(parent) THEN
    RAISE EXCEPTION 'Vehicle receipt must match the original actor and record.' USING ERRCODE = '23514';
  END IF;
  NEW.created_at := clock_timestamp();
  RETURN NEW;
END;
$$;
CREATE TRIGGER vehicle_demo_receipt_insert_guard
  BEFORE INSERT ON public.vehicle_create_submissions
  FOR EACH ROW EXECUTE FUNCTION public.guard_vehicle_demo_receipt_insert();

CREATE FUNCTION public.reject_vehicle_demo_mutation() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  RAISE EXCEPTION 'Initial vehicle demo records/history/receipts are immutable; reviewed correction support is not enabled.' USING ERRCODE = '23514';
END;
$$;
CREATE TRIGGER vehicle_demo_no_update_delete
  BEFORE UPDATE OR DELETE ON public.vehicle_records
  FOR EACH ROW EXECUTE FUNCTION public.reject_vehicle_demo_mutation();
CREATE TRIGGER vehicle_demo_no_truncate
  BEFORE TRUNCATE ON public.vehicle_records
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_vehicle_demo_mutation();
CREATE TRIGGER vehicle_demo_history_no_update_delete
  BEFORE UPDATE OR DELETE ON public.vehicle_record_history
  FOR EACH ROW EXECUTE FUNCTION public.reject_vehicle_demo_mutation();
CREATE TRIGGER vehicle_demo_history_no_truncate
  BEFORE TRUNCATE ON public.vehicle_record_history
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_vehicle_demo_mutation();
CREATE TRIGGER vehicle_demo_receipt_no_update_delete
  BEFORE UPDATE OR DELETE ON public.vehicle_create_submissions
  FOR EACH ROW EXECUTE FUNCTION public.reject_vehicle_demo_mutation();
CREATE TRIGGER vehicle_demo_receipt_no_truncate
  BEFORE TRUNCATE ON public.vehicle_create_submissions
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_vehicle_demo_mutation();

COMMENT ON TABLE public.vehicle_records IS
  'Synthetic local demonstration register only. No verified registration, ownership or official registry connection. Create/read-only first increment.';
COMMENT ON COLUMN public.vehicle_records.registration_country_code IS
  'Explicit two-letter country label, not proof of official registration or ISO-list validation. No country is inferred from the plate.';
COMMENT ON COLUMN public.vehicle_records.registration_jurisdiction IS
  'Explicit registration authority/region label. No inference from driver, location or plate; include state/province where applicable.';
COMMENT ON COLUMN public.vehicle_records.vin_or_chassis_number IS
  'Optional unverified synthetic identifier. Not format-validated or globally unique.';
COMMENT ON COLUMN public.vehicle_records.model_year IS
  'Optional stated model year with a broad storage bound, not verified manufacture or registration information.';
COMMENT ON TABLE public.vehicle_record_history IS
  'Transactional original creation snapshot. Not tamper-proof and not a vehicle custody or ownership history.';
COMMENT ON TABLE public.vehicle_create_submissions IS
  'Immutable create receipts. Authenticated API must commit record and receipt together and authorize before replay. Never store tokens.';

COMMIT;

-- Metadata checks only; these do not prove runtime or authorization correctness.
SELECT current_database() AS database_name,
       to_regclass('public.vehicle_records') AS records_table,
       to_regclass('public.vehicle_record_history') AS history_table,
       to_regclass('public.vehicle_create_submissions') AS receipts_table;
SELECT c.relname AS table_name, t.tgname AS trigger_name, t.tgenabled
FROM pg_catalog.pg_trigger t
JOIN pg_catalog.pg_class c ON c.oid = t.tgrelid
JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('vehicle_records', 'vehicle_record_history', 'vehicle_create_submissions')
  AND NOT t.tgisinternal
ORDER BY c.relname, t.tgname;
