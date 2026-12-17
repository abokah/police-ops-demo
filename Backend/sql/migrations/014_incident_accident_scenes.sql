-- 014_incident_accident_scenes.sql
-- FIRST TEST ONLY in police_app_rebuild_012_test. Do not run on working data yet.
-- Requires incidents/officers/incident_assignments from the baseline and 008/009.
-- Adds storage only. Existing incidents, incident types, occurrence times and
-- incident latitude/longitude are NOT rewritten. No photos, AI or attendance.
-- One structured scene record per ACCIDENT incident; people remain incident parties.
-- IMPORTANT future API contract:
--   1. Authenticate officer; recheck current role and reporter/active-assignee access.
--   2. Serialize duplicate-safe SAVE operations by submission reference.
--   3. Replay a saved original result before mutable edit/version checks, but only
--      AFTER current incident-access authorization. Never reopen locked incidents.
--   4. Lock incident first, then scene; supply previous_incident_version from
--      the reviewed parent incident and updated_by_officer_id from auth, NOT body.
--   5. This scene trigger advances the PARENT incident version and writes history.
--      API MUST NOT independently bump the incident or add a second history row.
--   6. Save replay payload/result in the SAME transaction. No auto-refresh retry.
-- Counts are officer observations, not medical certification; NULL = not recorded,
-- 0 = explicitly recorded zero. Device GPS and phone time are not trusted attestation.
-- SQL actor IDs are claims: these guards do not replace authenticated API access.
-- History is transactional, not a tamper-proof evidence archive. Database owners
-- can bypass triggers. Retention/deletion policy and evidence photos are separate work.

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE TABLE public.accident_weather_lookup (
  code TEXT PRIMARY KEY CHECK (char_length(code) BETWEEN 1 AND 100),
  label TEXT NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 200),
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE public.accident_road_condition_lookup (
  code TEXT PRIMARY KEY CHECK (char_length(code) BETWEEN 1 AND 100),
  label TEXT NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 200),
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE public.accident_lighting_lookup (
  code TEXT PRIMARY KEY CHECK (char_length(code) BETWEEN 1 AND 100),
  label TEXT NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 200),
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);
-- Configurable starter labels, not an official legal classification system.
-- Deactivate obsolete codes instead of deleting referenced rows. Lookup labels
-- may change; scene history retains raw codes, not historical lookup-label copies.
INSERT INTO public.accident_weather_lookup(code,label,sort_order) VALUES
 ('UNKNOWN','Not recorded / unknown',0), ('CLEAR','Clear',10),
 ('CLOUDY','Cloudy',20), ('RAIN','Rain',30), ('FOG','Fog / reduced visibility',40),
 ('OTHER','Other — describe in scene notes',90);
INSERT INTO public.accident_road_condition_lookup(code,label,sort_order) VALUES
 ('UNKNOWN','Not recorded / unknown',0), ('DRY','Dry',10), ('WET','Wet',20),
 ('FLOODED','Flooded',30), ('LOOSE_SURFACE','Loose surface / debris',40),
 ('DAMAGED','Damaged surface',50), ('OTHER','Other — describe in scene notes',90);
INSERT INTO public.accident_lighting_lookup(code,label,sort_order) VALUES
 ('UNKNOWN','Not recorded / unknown',0), ('DAYLIGHT','Daylight',10),
 ('DAWN_DUSK','Dawn / dusk',20), ('DARK_LIT','Dark — road lighting present',30),
 ('DARK_UNLIT','Dark — no road lighting observed',40),
 ('OTHER','Other — describe in scene notes',90);

CREATE TABLE public.incident_accident_scenes (
  incident_id UUID PRIMARY KEY REFERENCES public.incidents(id) ON DELETE RESTRICT,
  road_name TEXT CHECK (road_name IS NULL OR char_length(btrim(road_name)) BETWEEN 1 AND 200),
  weather_code TEXT NOT NULL DEFAULT 'UNKNOWN' REFERENCES public.accident_weather_lookup(code),
  road_condition_code TEXT NOT NULL DEFAULT 'UNKNOWN' REFERENCES public.accident_road_condition_lookup(code),
  lighting_code TEXT NOT NULL DEFAULT 'UNKNOWN' REFERENCES public.accident_lighting_lookup(code),
  vehicle_count INTEGER CHECK (vehicle_count BETWEEN 0 AND 10000),
  injured_count INTEGER CHECK (injured_count BETWEEN 0 AND 10000),
  fatality_count INTEGER CHECK (fatality_count BETWEEN 0 AND 10000),
  circumstances TEXT CHECK (circumstances IS NULL OR char_length(btrim(circumstances)) BETWEEN 1 AND 10000),
  scene_notes TEXT CHECK (scene_notes IS NULL OR char_length(btrim(scene_notes)) BETWEEN 1 AND 10000),
  location_source TEXT NOT NULL DEFAULT 'NOT_RECORDED'
    CHECK (location_source IN ('NOT_RECORDED','DEVICE_GPS','MANUAL')),
  scene_location_text TEXT CHECK (scene_location_text IS NULL OR char_length(btrim(scene_location_text)) BETWEEN 3 AND 500),
  scene_latitude DOUBLE PRECISION CHECK (scene_latitude BETWEEN -90 AND 90),
  scene_longitude DOUBLE PRECISION CHECK (scene_longitude BETWEEN -180 AND 180),
  scene_accuracy_meters DOUBLE PRECISION CHECK (scene_accuracy_meters BETWEEN 0 AND 100000),
  device_reported_at TIMESTAMPTZ CHECK (device_reported_at IS NULL OR isfinite(device_reported_at)),
  location_recorded_at TIMESTAMPTZ,
  previous_incident_version INTEGER NOT NULL CHECK (previous_incident_version > 0),
  incident_version INTEGER NOT NULL DEFAULT 1,
  created_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  updated_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  last_change_reason TEXT NOT NULL CHECK (char_length(btrim(last_change_reason)) BETWEEN 5 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT accident_scene_version_step CHECK (incident_version = previous_incident_version + 1),
  CONSTRAINT accident_scene_coordinate_pair CHECK ((scene_latitude IS NULL) = (scene_longitude IS NULL)),
  CONSTRAINT accident_scene_location_consistency CHECK (
    (location_source = 'NOT_RECORDED' AND scene_location_text IS NULL
      AND scene_latitude IS NULL AND scene_longitude IS NULL
      AND scene_accuracy_meters IS NULL AND device_reported_at IS NULL)
    OR (location_source = 'MANUAL' AND scene_location_text IS NOT NULL
      AND scene_accuracy_meters IS NULL AND device_reported_at IS NULL)
    OR (location_source = 'DEVICE_GPS' AND scene_latitude IS NOT NULL
      AND scene_longitude IS NOT NULL)
  )
);

CREATE TABLE public.incident_accident_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE RESTRICT,
  edited_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  event_type TEXT NOT NULL CHECK (event_type IN ('ACCIDENT_SCENE_CREATED','ACCIDENT_SCENE_UPDATED')),
  change_reason TEXT NOT NULL CHECK (char_length(btrim(change_reason)) BETWEEN 5 AND 2000),
  previous_version INTEGER NOT NULL CHECK (previous_version > 0),
  new_version INTEGER NOT NULL CHECK (new_version = previous_version + 1),
  before_data JSONB NOT NULL CHECK (jsonb_typeof(before_data) = 'object'),
  after_data JSONB NOT NULL CHECK (jsonb_typeof(after_data) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (incident_id, new_version)
);
CREATE INDEX incident_accident_history_parent_idx
  ON public.incident_accident_history(incident_id,created_at DESC,id DESC);

CREATE TABLE public.incident_accident_submissions (
  submission_id UUID PRIMARY KEY,
  officer_id UUID NOT NULL REFERENCES public.officers(id),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE RESTRICT,
  operation TEXT NOT NULL CHECK (operation = 'SAVE_ACCIDENT_SCENE'),
  normalized_payload JSONB NOT NULL CHECK (jsonb_typeof(normalized_payload) = 'object'),
  response_payload JSONB NOT NULL CHECK (jsonb_typeof(response_payload) = 'object'),
  response_status INTEGER NOT NULL CHECK (response_status IN (200,201)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX incident_accident_submissions_owner_idx
  ON public.incident_accident_submissions(officer_id,incident_id,created_at DESC);

CREATE FUNCTION public.guard_incident_accident_scene() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
  parent_row public.incidents%ROWTYPE;
  actor_role TEXT;
  omitted TEXT[] := ARRAY['previous_incident_version','incident_version',
    'created_by_officer_id','updated_by_officer_id','last_change_reason',
    'created_at','updated_at','location_recorded_at'];
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Accident scene deletion is not enabled; retain history and use a reviewed correction.' USING ERRCODE='23514';
  END IF;
  IF TG_OP = 'UPDATE' AND (NEW.incident_id IS DISTINCT FROM OLD.incident_id
    OR NEW.created_by_officer_id IS DISTINCT FROM OLD.created_by_officer_id
    OR NEW.created_at IS DISTINCT FROM OLD.created_at) THEN
    RAISE EXCEPTION 'Accident scene identity and original creator/time cannot change.' USING ERRCODE='23514';
  END IF;
  SELECT * INTO parent_row FROM public.incidents WHERE id=NEW.incident_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Incident not found.' USING ERRCODE='23503'; END IF;
  SELECT role INTO actor_role FROM public.officers WHERE id=NEW.updated_by_officer_id;
  IF NOT FOUND OR actor_role IS NULL THEN
    RAISE EXCEPTION 'Editing officer not found.' USING ERRCODE='23503';
  END IF;
  IF actor_role <> 'ADMIN'
    AND parent_row.reported_by_officer_id IS DISTINCT FROM NEW.updated_by_officer_id
    AND NOT EXISTS (SELECT 1 FROM public.incident_assignments a
      WHERE a.incident_id=NEW.incident_id AND a.officer_id=NEW.updated_by_officer_id
      AND a.revoked_at IS NULL) THEN
    RAISE EXCEPTION 'Incident not found for this editing officer.' USING ERRCODE='42501';
  END IF;
  IF parent_row.incident_type <> 'ACCIDENT' THEN
    RAISE EXCEPTION 'Structured accident scenes require an ACCIDENT incident; do not silently reclassify GENERAL records.' USING ERRCODE='23514';
  END IF;
  IF parent_row.status IN ('APPROVED','CLOSED') THEN
    RAISE EXCEPTION 'Incident is locked. An admin must reopen it to UNDER_REVIEW with a reason before editing its accident scene.' USING ERRCODE='23514';
  END IF;
  IF NEW.previous_incident_version IS DISTINCT FROM parent_row.row_version THEN
    RAISE EXCEPTION 'Incident changed. Refresh and review before retrying.' USING ERRCODE='40001';
  END IF;
  IF parent_row.row_version >= 2147483647 THEN
    RAISE EXCEPTION 'Incident version limit reached; administrator maintenance required.' USING ERRCODE='23514';
  END IF;
  IF NEW.last_change_reason IS NULL OR char_length(btrim(NEW.last_change_reason)) NOT BETWEEN 5 AND 2000 THEN
    RAISE EXCEPTION 'Supply a change reason of 5-2000 characters.' USING ERRCODE='23514';
  END IF;
  IF TG_OP='INSERT' THEN
    IF NEW.created_by_officer_id IS DISTINCT FROM NEW.updated_by_officer_id THEN
      RAISE EXCEPTION 'Original scene creator must match the first editing officer.' USING ERRCODE='23514';
    END IF;
    NEW.created_at := clock_timestamp();
  ELSE
    IF (to_jsonb(NEW) - omitted) IS NOT DISTINCT FROM (to_jsonb(OLD) - omitted) THEN
      RAISE EXCEPTION 'No accident scene information changed.' USING ERRCODE='23514';
    END IF;
  END IF;
  -- Inactive legacy codes may remain unchanged; new/changed selections must be active.
  IF TG_OP='INSERT' THEN
    IF NOT EXISTS (SELECT 1 FROM public.accident_weather_lookup WHERE code=NEW.weather_code AND active)
      OR NOT EXISTS (SELECT 1 FROM public.accident_road_condition_lookup WHERE code=NEW.road_condition_code AND active)
      OR NOT EXISTS (SELECT 1 FROM public.accident_lighting_lookup WHERE code=NEW.lighting_code AND active) THEN
      RAISE EXCEPTION 'Selected accident condition is unknown or inactive.' USING ERRCODE='23514';
    END IF;
  ELSE
    IF (NEW.weather_code IS DISTINCT FROM OLD.weather_code AND NOT EXISTS
        (SELECT 1 FROM public.accident_weather_lookup WHERE code=NEW.weather_code AND active))
      OR (NEW.road_condition_code IS DISTINCT FROM OLD.road_condition_code AND NOT EXISTS
        (SELECT 1 FROM public.accident_road_condition_lookup WHERE code=NEW.road_condition_code AND active))
      OR (NEW.lighting_code IS DISTINCT FROM OLD.lighting_code AND NOT EXISTS
        (SELECT 1 FROM public.accident_lighting_lookup WHERE code=NEW.lighting_code AND active)) THEN
      RAISE EXCEPTION 'Selected accident condition is unknown or inactive.' USING ERRCODE='23514';
    END IF;
  END IF;
  IF TG_OP='INSERT' THEN
    NEW.location_recorded_at := CASE WHEN NEW.location_source='NOT_RECORDED' THEN NULL ELSE clock_timestamp() END;
  ELSIF ROW(NEW.location_source,NEW.scene_location_text,NEW.scene_latitude,
      NEW.scene_longitude,NEW.scene_accuracy_meters,NEW.device_reported_at)
    IS DISTINCT FROM ROW(OLD.location_source,OLD.scene_location_text,OLD.scene_latitude,
      OLD.scene_longitude,OLD.scene_accuracy_meters,OLD.device_reported_at) THEN
    NEW.location_recorded_at := CASE WHEN NEW.location_source='NOT_RECORDED' THEN NULL ELSE clock_timestamp() END;
  ELSE
    NEW.location_recorded_at := OLD.location_recorded_at;
  END IF;
  NEW.last_change_reason := btrim(NEW.last_change_reason);
  NEW.incident_version := parent_row.row_version + 1;
  NEW.updated_at := clock_timestamp();
  -- Preserve existing incident update convention; no legacy timezone conversion.
  UPDATE public.incidents SET row_version=NEW.incident_version, updated_at=NOW(),
    updated_by_officer_id=NEW.updated_by_officer_id WHERE id=NEW.incident_id;
  RETURN NEW;
END;
$$;
CREATE TRIGGER incident_accident_scene_guard
  BEFORE INSERT OR UPDATE OR DELETE ON public.incident_accident_scenes
  FOR EACH ROW EXECUTE FUNCTION public.guard_incident_accident_scene();

CREATE FUNCTION public.audit_incident_accident_scene() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE before_snapshot JSONB;
BEGIN
  IF TG_OP='INSERT' THEN before_snapshot := '{}'::jsonb;
  ELSE before_snapshot := to_jsonb(OLD); END IF;
  INSERT INTO public.incident_accident_history(incident_id,edited_by_officer_id,
    event_type,change_reason,previous_version,new_version,before_data,after_data)
  VALUES (NEW.incident_id,NEW.updated_by_officer_id,
    CASE WHEN TG_OP='INSERT' THEN 'ACCIDENT_SCENE_CREATED' ELSE 'ACCIDENT_SCENE_UPDATED' END,
    NEW.last_change_reason,NEW.previous_incident_version,NEW.incident_version,
    before_snapshot,to_jsonb(NEW));
  RETURN NEW;
END;
$$;
CREATE TRIGGER incident_accident_scene_audit
  AFTER INSERT OR UPDATE ON public.incident_accident_scenes
  FOR EACH ROW EXECUTE FUNCTION public.audit_incident_accident_scene();

COMMENT ON TABLE public.incident_accident_scenes IS
 'Structured observations for ACCIDENT incidents only. Parent incident version is advanced by the guard; audit history is generated transactionally. This is not evidence photo storage or a finding of fault.';
COMMENT ON COLUMN public.incident_accident_scenes.location_recorded_at IS
 'Server receipt/update time for the scene-location fields, NOT the time of the accident or proof of physical presence.';
COMMENT ON COLUMN public.incident_accident_scenes.device_reported_at IS
 'Optional unverified device clock time supplied with DEVICE_GPS; not trusted server time.';
COMMENT ON COLUMN public.incident_accident_scenes.incident_version IS
 'Parent version immediately after the last scene write; later incident edits/assignments may advance the parent again. Future edits must review the CURRENT parent version.';
COMMENT ON TABLE public.incident_accident_history IS
 'Scene snapshots written automatically with each successful scene save. API reads must enforce current parent-incident access. Not a tamper-proof archive.';
COMMENT ON TABLE public.incident_accident_submissions IS
 'Original authorized SAVE response snapshots for duplicate-safe recovery. No tokens. Current incident access must be checked before replay; later history is not overwritten by replay.';

COMMIT;

-- Read-only installation checks; no incident/scene/demo rows are inserted above.
SELECT current_database();
SELECT to_regclass('public.incident_accident_scenes') AS scenes,
       to_regclass('public.incident_accident_history') AS history,
       to_regclass('public.incident_accident_submissions') AS submissions;
SELECT 'weather' AS lookup, COUNT(*) AS rows FROM public.accident_weather_lookup
UNION ALL SELECT 'road_conditions',COUNT(*) FROM public.accident_road_condition_lookup
UNION ALL SELECT 'lighting',COUNT(*) FROM public.accident_lighting_lookup;
SELECT tgname,tgenabled FROM pg_trigger
WHERE tgrelid='public.incident_accident_scenes'::regclass AND NOT tgisinternal
ORDER BY tgname;
