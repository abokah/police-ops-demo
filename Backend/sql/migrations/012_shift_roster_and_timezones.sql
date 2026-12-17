-- NEW FILE: Backend/sql/migrations/012_shift_roster_and_timezones.sql
-- Run the COMPLETE file once in police_app after a protected backup.
-- Complete file ends with COMMIT and verification queries. Do not run
-- an incomplete version lacking that footer.
-- Adds roster storage; does not change profiles, logins or incident data.
-- Installs available btree_gist if CREATE permission allows. On errors stop.
-- Initial catalogue: The Gambia + one DEFAULT roster region + Africa/Banjul.
-- DEFAULT is a setup template, not an invented station. Other countries/
-- regions need reviewed lookup entries; no global geography auto-detection.
-- Backend/mobile code is still needed for auth, timezone/DST input handling,
-- user-friendly overlap reasons, versions and transactional history.
-- First-version rule: after ANY assignment is recorded, shift time/region
-- snapshots cannot be edited. Reschedule by cancellation + a new shift.
-- Back-to-back periods are allowed; rest/travel buffers are not implemented.

BEGIN;
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE public.roster_countries (
  country_code TEXT PRIMARY KEY CHECK (country_code ~ '^[A-Z]{2}$'),
  country_name TEXT NOT NULL CHECK (char_length(btrim(country_name)) BETWEEN 1 AND 200),
  active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE public.roster_operating_regions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code TEXT NOT NULL REFERENCES public.roster_countries(country_code),
  region_code TEXT NOT NULL CHECK (char_length(btrim(region_code)) BETWEEN 1 AND 100),
  region_name TEXT NOT NULL CHECK (char_length(btrim(region_name)) BETWEEN 1 AND 200),
  timezone_name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  region_version INTEGER NOT NULL DEFAULT 1 CHECK (region_version > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (country_code, region_code)
);
CREATE TABLE public.roster_settings (
  singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (singleton),
  default_region_id UUID NOT NULL REFERENCES public.roster_operating_regions(id)
);

CREATE TABLE public.staff_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 200),
  operating_region_id UUID NOT NULL REFERENCES public.roster_operating_regions(id),
  region_version INTEGER NOT NULL CHECK (region_version > 0),
  country_code TEXT NOT NULL,
  country_name TEXT NOT NULL,
  region_name TEXT NOT NULL,
  timezone_name TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  division TEXT,
  location_text TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'CANCELLED')),
  row_version INTEGER NOT NULL DEFAULT 1 CHECK (row_version > 0),
  created_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  updated_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ,
  cancelled_by_officer_id UUID REFERENCES public.officers(id),
  cancellation_reason TEXT,
  CONSTRAINT staff_shift_finite_period CHECK (isfinite(starts_at) AND isfinite(ends_at) AND ends_at > starts_at),
  CONSTRAINT staff_shift_cancellation_fields CHECK (
    (status = 'SCHEDULED' AND cancelled_at IS NULL AND cancelled_by_officer_id IS NULL AND cancellation_reason IS NULL)
    OR (status = 'CANCELLED' AND cancelled_at IS NOT NULL AND cancelled_by_officer_id IS NOT NULL
      AND cancellation_reason IS NOT NULL AND char_length(btrim(cancellation_reason)) BETWEEN 5 AND 2000)
  )
);
CREATE INDEX staff_shifts_period_idx ON public.staff_shifts (starts_at, id);
CREATE TABLE public.staff_shift_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id UUID NOT NULL REFERENCES public.staff_shifts(id),
  officer_id UUID NOT NULL REFERENCES public.officers(id),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  timezone_name TEXT NOT NULL,
  shift_title_snapshot TEXT NOT NULL,
  assigned_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  assignment_reason TEXT NOT NULL CHECK (char_length(btrim(assignment_reason)) BETWEEN 5 AND 2000),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  revoked_by_officer_id UUID REFERENCES public.officers(id),
  revocation_reason TEXT,
  CONSTRAINT staff_assignment_finite_period CHECK (isfinite(starts_at) AND isfinite(ends_at) AND ends_at > starts_at),
  CONSTRAINT staff_assignment_revocation_fields CHECK (
    (revoked_at IS NULL AND revoked_by_officer_id IS NULL AND revocation_reason IS NULL)
    OR (revoked_at IS NOT NULL AND revoked_by_officer_id IS NOT NULL AND revocation_reason IS NOT NULL
      AND char_length(btrim(revocation_reason)) BETWEEN 5 AND 2000 AND revoked_at >= assigned_at)
  ),
  CONSTRAINT staff_shift_no_active_overlap EXCLUDE USING gist (
    officer_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  ) WHERE (revoked_at IS NULL)
);
-- Half-open periods permit adjacent shifts: an end equal to the next start
-- is not overlap. No rest/travel buffer or legal working-hour policy implied.
CREATE UNIQUE INDEX staff_shift_one_active_assignment
  ON public.staff_shift_assignments (shift_id, officer_id) WHERE revoked_at IS NULL;
CREATE INDEX staff_shift_assignments_officer_idx
  ON public.staff_shift_assignments (officer_id, starts_at, id);
CREATE INDEX staff_shift_assignments_shift_idx
  ON public.staff_shift_assignments (shift_id, assigned_at, id);

CREATE TABLE public.staff_shift_history (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  shift_id UUID NOT NULL REFERENCES public.staff_shifts(id),
  event_type TEXT NOT NULL CHECK (event_type IN (
    'SHIFT_CREATED', 'SHIFT_UPDATED', 'SHIFT_CANCELLED', 'OFFICER_ASSIGNED', 'ASSIGNMENT_REVOKED'
  )),
  assignment_id UUID REFERENCES public.staff_shift_assignments(id),
  officer_id UUID REFERENCES public.officers(id),
  acted_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  reason TEXT NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 5 AND 2000),
  previous_version INTEGER,
  new_version INTEGER NOT NULL CHECK (new_version > 0),
  before_data JSONB NOT NULL CHECK (jsonb_typeof(before_data) = 'object'),
  after_data JSONB NOT NULL CHECK (jsonb_typeof(after_data) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT staff_shift_history_version_step CHECK (
    (event_type = 'SHIFT_CREATED' AND previous_version IS NULL AND new_version = 1)
    OR (event_type <> 'SHIFT_CREATED' AND previous_version IS NOT NULL
        AND previous_version > 0 AND new_version = previous_version + 1)
  ),
  UNIQUE (shift_id, new_version)
);
CREATE INDEX staff_shift_history_shift_idx ON public.staff_shift_history (shift_id, created_at, id);
CREATE TABLE public.staff_shift_submissions (
  submission_id UUID PRIMARY KEY,
  officer_id UUID NOT NULL REFERENCES public.officers(id),
  shift_id UUID NOT NULL REFERENCES public.staff_shifts(id),
  request_payload JSONB NOT NULL CHECK (jsonb_typeof(request_payload) = 'object'),
  result_payload JSONB NOT NULL CHECK (jsonb_typeof(result_payload) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX staff_shift_submissions_officer_idx ON public.staff_shift_submissions (officer_id, created_at);
-- Matching backend must check replay before mutable configuration checks,
-- enforce same officer/normalized request, and create shift/history/replay
-- in one transaction. Do not casually delete submission or history rows.
-- Cancellation should revoke all active assignments in one transaction and
-- write ONE versioned SHIFT_CANCELLED summary containing revoked references.
-- Individual revocation actors/times/reasons also remain on lifecycle rows.
CREATE FUNCTION public.roster_validate_region() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = NEW.timezone_name) THEN
    RAISE EXCEPTION 'Unknown IANA timezone' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF ROW(NEW.id, NEW.country_code, NEW.region_code) IS DISTINCT FROM ROW(OLD.id, OLD.country_code, OLD.region_code) THEN
      RAISE EXCEPTION 'Region identity is immutable; add a new region' USING ERRCODE = '23514';
    END IF;
    IF ROW(NEW.region_name, NEW.timezone_name, NEW.active) IS DISTINCT FROM ROW(OLD.region_name, OLD.timezone_name, OLD.active) THEN
      NEW.region_version := OLD.region_version + 1;
    ELSE NEW.region_version := OLD.region_version;
    END IF;
    NEW.updated_at := NOW();
  ELSE NEW.region_version := 1;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER roster_region_guard BEFORE INSERT OR UPDATE ON public.roster_operating_regions
FOR EACH ROW EXECUTE FUNCTION public.roster_validate_region();

CREATE FUNCTION public.roster_guard_shift() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE r RECORD; choose_region BOOLEAN := FALSE;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'SCHEDULED' OR NEW.row_version <> 1 THEN
      RAISE EXCEPTION 'New shifts must start scheduled at version 1' USING ERRCODE = '23514';
    END IF;
    choose_region := TRUE;
  ELSE
    IF OLD.status = 'CANCELLED' THEN
      RAISE EXCEPTION 'Cancelled shifts are read-only; create a new shift' USING ERRCODE = '23514';
    END IF;
    IF ROW(NEW.id, NEW.created_by_officer_id, NEW.created_at)
      IS DISTINCT FROM ROW(OLD.id, OLD.created_by_officer_id, OLD.created_at) THEN
      RAISE EXCEPTION 'Shift identity and creator are immutable' USING ERRCODE = '23514';
    END IF;
    IF NEW.row_version <> OLD.row_version + 1 THEN
      RAISE EXCEPTION 'Shift updates must advance the reviewed version' USING ERRCODE = '23514';
    END IF;
    choose_region := ROW(NEW.operating_region_id, NEW.region_version)
      IS DISTINCT FROM ROW(OLD.operating_region_id, OLD.region_version);
    IF (choose_region OR ROW(NEW.starts_at, NEW.ends_at) IS DISTINCT FROM ROW(OLD.starts_at, OLD.ends_at))
      AND EXISTS (SELECT 1 FROM public.staff_shift_assignments WHERE shift_id = OLD.id) THEN
      RAISE EXCEPTION 'Assigned shift timing/region is immutable; cancel and create a replacement' USING ERRCODE = '23514';
    END IF;
    IF NOT choose_region AND ROW(NEW.country_code, NEW.country_name, NEW.region_name, NEW.timezone_name)
      IS DISTINCT FROM ROW(OLD.country_code, OLD.country_name, OLD.region_name, OLD.timezone_name) THEN
      RAISE EXCEPTION 'Timezone/location snapshots are not directly editable' USING ERRCODE = '23514';
    END IF;
    IF NEW.status = 'CANCELLED' AND EXISTS (
      SELECT 1 FROM public.staff_shift_assignments WHERE shift_id = OLD.id AND revoked_at IS NULL
    ) THEN
      RAISE EXCEPTION 'Revoke active assignments before cancelling the shift' USING ERRCODE = '23514';
    END IF;
    NEW.updated_at := NOW();
  END IF;
  IF choose_region THEN
    SELECT rr.country_code, rr.region_name, rr.timezone_name, rr.region_version,
      rr.active, cc.country_name AS country_label, cc.active AS country_active
      INTO r FROM public.roster_operating_regions rr
      JOIN public.roster_countries cc ON cc.country_code = rr.country_code
      WHERE rr.id = NEW.operating_region_id FOR SHARE OF rr, cc;
    IF NOT FOUND OR NOT r.active OR NOT r.country_active THEN
      RAISE EXCEPTION 'Choose an active configured country/region' USING ERRCODE = '23514';
    END IF;
    IF NEW.region_version IS DISTINCT FROM r.region_version THEN
      RAISE EXCEPTION 'Operating region changed; refresh and review timezone' USING ERRCODE = '40001';
    END IF;
    NEW.country_code := r.country_code; NEW.country_name := r.country_label;
    NEW.region_name := r.region_name; NEW.timezone_name := r.timezone_name;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER staff_shift_guard BEFORE INSERT OR UPDATE ON public.staff_shifts
FOR EACH ROW EXECUTE FUNCTION public.roster_guard_shift();
CREATE FUNCTION public.roster_guard_assignment() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE s RECORD;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.revoked_at IS NOT NULL THEN
      RAISE EXCEPTION 'New assignments must be active' USING ERRCODE = '23514';
    END IF;
    SELECT id, starts_at, ends_at, timezone_name, title, status INTO s
      FROM public.staff_shifts WHERE id = NEW.shift_id FOR UPDATE;
    IF NOT FOUND OR s.status <> 'SCHEDULED' THEN
      RAISE EXCEPTION 'Assign only to an existing scheduled shift' USING ERRCODE = '23514';
    END IF;
    -- Never trust client-provided period snapshots for overlap checks.
    NEW.starts_at := s.starts_at; NEW.ends_at := s.ends_at;
    NEW.timezone_name := s.timezone_name; NEW.shift_title_snapshot := s.title;
  ELSE
    IF OLD.revoked_at IS NOT NULL THEN
      RAISE EXCEPTION 'Revoked assignments are immutable; use a new assignment' USING ERRCODE = '23514';
    END IF;
    IF ROW(NEW.id, NEW.shift_id, NEW.officer_id, NEW.starts_at, NEW.ends_at,
       NEW.timezone_name, NEW.shift_title_snapshot, NEW.assigned_by_officer_id,
       NEW.assignment_reason, NEW.assigned_at)
       IS DISTINCT FROM ROW(OLD.id, OLD.shift_id, OLD.officer_id, OLD.starts_at, OLD.ends_at,
       OLD.timezone_name, OLD.shift_title_snapshot, OLD.assigned_by_officer_id,
       OLD.assignment_reason, OLD.assigned_at) THEN
      RAISE EXCEPTION 'Assignment identity and original snapshot are immutable' USING ERRCODE = '23514';
    END IF;
    IF NEW.revoked_at IS NULL THEN
      RAISE EXCEPTION 'Only explicit revocation updates are supported' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER staff_shift_assignment_guard BEFORE INSERT OR UPDATE ON public.staff_shift_assignments
FOR EACH ROW EXECUTE FUNCTION public.roster_guard_assignment();
-- Verify the INITIAL GMT deployment at the current date only. Future
-- dates must use full IANA rules, not this current offset as a fixed rule.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_timezone_names WHERE name = 'Africa/Banjul'
      AND utc_offset = INTERVAL '0 seconds' AND is_dst = FALSE
  ) THEN
    RAISE EXCEPTION 'Initial Africa/Banjul GMT configuration requires review';
  END IF;
END;
$$;
INSERT INTO public.roster_countries (country_code, country_name)
VALUES ('GM', 'The Gambia');
INSERT INTO public.roster_operating_regions (country_code, region_code, region_name, timezone_name)
VALUES ('GM', 'DEFAULT', 'Default roster region', 'Africa/Banjul');
INSERT INTO public.roster_settings (singleton, default_region_id)
SELECT TRUE, id FROM public.roster_operating_regions WHERE country_code = 'GM' AND region_code = 'DEFAULT';

COMMENT ON TABLE public.roster_operating_regions IS
  'Reviewed country/region-to-IANA mappings. Not a complete worldwide catalogue. SQL configuration changes are not automatically officer-audited; existing shift snapshots remain separate.';
COMMENT ON TABLE public.staff_shift_assignments IS
  'Assignment lifecycle snapshots. Active means not revoked, NOT proof of actual on-duty attendance. No overlap override. Exclusion applies per officer UUID across regions in this database.';
COMMENT ON CONSTRAINT staff_shift_no_active_overlap ON public.staff_shift_assignments IS
  'Rejects overlapping active [start,end) periods. Backend must catch 23P01, roll back, and provide an authorized user a clear conflict explanation without raw database detail.';
COMMENT ON TABLE public.staff_shift_history IS
  'Versioned application events written with matching mutations. Not automatic SQL auditing or a tamper-proof archive. Never store tokens/passwords.';
COMMENT ON TABLE public.staff_shift_submissions IS
  'Original creation replay records. Preserve originating officer, normalized input and response. Retain for delayed retries; no credentials.';

COMMIT;

-- Final verification (read-only): expected database police_app.
SELECT current_database();
SELECT extname, extversion FROM pg_extension WHERE extname = 'btree_gist';
SELECT to_regclass('public.roster_countries') AS roster_countries,
       to_regclass('public.roster_operating_regions') AS roster_operating_regions,
       to_regclass('public.roster_settings') AS roster_settings;
SELECT to_regclass('public.staff_shifts') AS staff_shifts,
       to_regclass('public.staff_shift_assignments') AS staff_shift_assignments,
       to_regclass('public.staff_shift_history') AS staff_shift_history,
       to_regclass('public.staff_shift_submissions') AS staff_shift_submissions;
SELECT conname, pg_get_constraintdef(oid) AS definition FROM pg_constraint
WHERE conrelid = 'public.staff_shift_assignments'::regclass
  AND conname = 'staff_shift_no_active_overlap';
SELECT c.country_code, c.country_name, r.region_code, r.region_name,
       r.timezone_name, r.region_version
FROM public.roster_settings s JOIN public.roster_operating_regions r ON r.id = s.default_region_id
JOIN public.roster_countries c ON c.country_code = r.country_code;

-- Apply once. If it fails inside BEGIN, roll back the failed transaction
-- before inspection; do not rerun old migrations or hide duplicate objects.
-- This adds structural/overlap guards only. APIs, friendly denial reasons,
-- creation replay, country setup UI, My Shifts and roster screens are pending.

