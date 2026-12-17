-- NEW FILE: Backend/sql/migrations/013_extra_shift_availability.sql
-- FIRST TEST in police_app_rebuild_012_test, after migration 012.
-- Do NOT apply to working police_app until separately reviewed/backed up.
-- Run COMPLETE file once. It ends with COMMIT and read-only verification.
-- STORAGE/GUARDS ONLY: matching authenticated APIs/mobile screens come next.
-- Availability is an OFFER of time, never attendance, check-in, or on-duty proof.
-- Admin ALLOCATED means an actual matching roster assignment was provided.
-- Another current ADMIN must decide; no officer approves/declines own request.
-- Normal late arrival/early departure is NOT an extra-duty approval scenario.
-- Attendance, extra-duty check-in approvals and pending checkouts are separate
-- future work. This migration does not record actual working time or payments.
-- Existing profiles, roster shifts/assignments, credentials and incidents unchanged.
BEGIN;

CREATE TABLE public.staff_extra_shift_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id UUID NOT NULL REFERENCES public.officers(id),
  operating_region_id UUID NOT NULL REFERENCES public.roster_operating_regions(id),
  region_version INTEGER NOT NULL CHECK (region_version > 0),
  country_code TEXT NOT NULL,
  country_name TEXT NOT NULL,
  region_name TEXT NOT NULL,
  timezone_name TEXT NOT NULL,
  available_from TIMESTAMPTZ NOT NULL,
  available_until TIMESTAMPTZ NOT NULL,
  request_reason TEXT NOT NULL CHECK (char_length(btrim(request_reason)) BETWEEN 5 AND 2000),
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','ALLOCATED','DECLINED','WITHDRAWN')),
  row_version INTEGER NOT NULL DEFAULT 1 CHECK (row_version > 0),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  allocated_shift_id UUID REFERENCES public.staff_shifts(id),
  allocated_assignment_id UUID REFERENCES public.staff_shift_assignments(id),
  decided_by_officer_id UUID REFERENCES public.officers(id),
  decided_at TIMESTAMPTZ,
  decision_reason TEXT,
  withdrawn_by_officer_id UUID REFERENCES public.officers(id),
  withdrawn_at TIMESTAMPTZ,
  withdrawal_reason TEXT,
  CONSTRAINT extra_shift_finite_period CHECK (
    isfinite(available_from) AND isfinite(available_until) AND available_until > available_from
  ),
  CONSTRAINT extra_shift_finite_receipt CHECK (isfinite(requested_at) AND isfinite(updated_at)),
  CONSTRAINT extra_shift_no_self_decision CHECK (
    decided_by_officer_id IS NULL OR decided_by_officer_id <> officer_id
  ),
  CONSTRAINT extra_shift_decision_clock CHECK (
    decided_at IS NULL OR (isfinite(decided_at) AND decided_at >= requested_at)
  ),
  CONSTRAINT extra_shift_withdrawal_clock CHECK (
    withdrawn_at IS NULL OR (isfinite(withdrawn_at) AND withdrawn_at >= requested_at)
  ),
  CONSTRAINT extra_shift_state_fields CHECK (
    (status = 'PENDING'
      AND allocated_shift_id IS NULL AND allocated_assignment_id IS NULL
      AND decided_by_officer_id IS NULL AND decided_at IS NULL AND decision_reason IS NULL
      AND withdrawn_by_officer_id IS NULL AND withdrawn_at IS NULL AND withdrawal_reason IS NULL)
    OR
    (status IN ('ALLOCATED','DECLINED')
      AND decided_by_officer_id IS NOT NULL AND decided_at IS NOT NULL
      AND decision_reason IS NOT NULL AND char_length(btrim(decision_reason)) BETWEEN 5 AND 2000
      AND withdrawn_by_officer_id IS NULL AND withdrawn_at IS NULL AND withdrawal_reason IS NULL
      AND ((status = 'ALLOCATED' AND allocated_shift_id IS NOT NULL AND allocated_assignment_id IS NOT NULL)
        OR (status = 'DECLINED' AND allocated_shift_id IS NULL AND allocated_assignment_id IS NULL)))
    OR
    (status = 'WITHDRAWN'
      AND allocated_shift_id IS NULL AND allocated_assignment_id IS NULL
      AND decided_by_officer_id IS NULL AND decided_at IS NULL AND decision_reason IS NULL
      AND withdrawn_by_officer_id IS NOT NULL AND withdrawn_by_officer_id = officer_id
      AND withdrawn_at IS NOT NULL AND withdrawal_reason IS NOT NULL
      AND char_length(btrim(withdrawal_reason)) BETWEEN 5 AND 2000)
  )
);
CREATE INDEX staff_extra_shift_requests_officer_idx
  ON public.staff_extra_shift_requests (officer_id, requested_at, id);
CREATE INDEX staff_extra_shift_requests_queue_idx
  ON public.staff_extra_shift_requests (status, available_from, id);
CREATE UNIQUE INDEX staff_extra_shift_same_pending_offer
  ON public.staff_extra_shift_requests (officer_id, operating_region_id, available_from, available_until)
  WHERE status = 'PENDING';
CREATE UNIQUE INDEX staff_extra_shift_one_allocation_reference
  ON public.staff_extra_shift_requests (allocated_assignment_id)
  WHERE allocated_assignment_id IS NOT NULL;

CREATE TABLE public.staff_extra_shift_history (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES public.staff_extra_shift_requests(id),
  event_type TEXT NOT NULL CHECK (event_type IN (
    'AVAILABILITY_REQUESTED','EXTRA_SHIFT_ALLOCATED','REQUEST_DECLINED','REQUEST_WITHDRAWN'
  )),
  acted_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  reason TEXT NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 5 AND 2000),
  previous_version INTEGER,
  new_version INTEGER NOT NULL CHECK (new_version > 0),
  before_data JSONB NOT NULL CHECK (jsonb_typeof(before_data) = 'object'),
  after_data JSONB NOT NULL CHECK (jsonb_typeof(after_data) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT extra_shift_history_version_step CHECK (
    (event_type = 'AVAILABILITY_REQUESTED' AND previous_version IS NULL AND new_version = 1)
    OR (event_type <> 'AVAILABILITY_REQUESTED' AND previous_version IS NOT NULL
      AND previous_version > 0 AND new_version = previous_version + 1)
  ),
  UNIQUE (request_id, new_version)
);
CREATE INDEX staff_extra_shift_history_request_idx
  ON public.staff_extra_shift_history (request_id, created_at, id);

CREATE TABLE public.staff_extra_shift_submissions (
  submission_id UUID PRIMARY KEY,
  submitted_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  request_id UUID NOT NULL REFERENCES public.staff_extra_shift_requests(id),
  operation TEXT NOT NULL CHECK (operation IN ('REQUEST','ALLOCATE','DECLINE','WITHDRAW')),
  request_payload JSONB NOT NULL CHECK (jsonb_typeof(request_payload) = 'object'),
  result_payload JSONB NOT NULL CHECK (jsonb_typeof(result_payload) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX staff_extra_shift_submissions_officer_idx
  ON public.staff_extra_shift_submissions (submitted_by_officer_id, created_at);

CREATE FUNCTION public.guard_extra_shift_request() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE r RECORD; allocation RECORD; actor_role TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Retain availability requests and history; use explicit withdrawal or decision'
      USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'PENDING' OR NEW.row_version <> 1 THEN
      RAISE EXCEPTION 'New availability requests must be pending at version 1' USING ERRCODE = '23514';
    END IF;
    SELECT rr.region_version, rr.region_name, rr.timezone_name, rr.country_code,
      rr.active, cc.active AS country_active, cc.country_name
      INTO r FROM public.roster_operating_regions rr
      JOIN public.roster_countries cc ON cc.country_code = rr.country_code
      WHERE rr.id = NEW.operating_region_id FOR SHARE OF rr, cc;
    IF NOT FOUND OR NOT r.active OR NOT r.country_active THEN
      RAISE EXCEPTION 'Choose an active configured operating region' USING ERRCODE = '23514';
    END IF;
    IF NEW.region_version IS DISTINCT FROM r.region_version THEN
      RAISE EXCEPTION 'Operating region changed; refresh and review availability' USING ERRCODE = '40001';
    END IF;
    NEW.country_code := r.country_code; NEW.country_name := r.country_name;
    NEW.region_name := r.region_name; NEW.timezone_name := r.timezone_name;
    -- Receipt is an authoritative storage timestamp, NOT an attendance start.
    NEW.requested_at := clock_timestamp(); NEW.updated_at := NEW.requested_at;
    IF NEW.available_until <= NEW.requested_at THEN
      RAISE EXCEPTION 'Availability must include time that has not already ended' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.status <> 'PENDING' THEN
    RAISE EXCEPTION 'Final availability decisions are read-only; retain the record' USING ERRCODE = '23514';
  END IF;
  IF ROW(NEW.id,NEW.officer_id,NEW.operating_region_id,NEW.region_version,
      NEW.country_code,NEW.country_name,NEW.region_name,NEW.timezone_name,
      NEW.available_from,NEW.available_until,NEW.request_reason,NEW.requested_at)
    IS DISTINCT FROM ROW(OLD.id,OLD.officer_id,OLD.operating_region_id,OLD.region_version,
      OLD.country_code,OLD.country_name,OLD.region_name,OLD.timezone_name,
      OLD.available_from,OLD.available_until,OLD.request_reason,OLD.requested_at) THEN
    RAISE EXCEPTION 'Original availability identity, period, reason and snapshots are immutable'
      USING ERRCODE = '23514';
  END IF;
  IF NEW.row_version <> OLD.row_version + 1 OR NEW.status NOT IN ('ALLOCATED','DECLINED','WITHDRAWN') THEN
    RAISE EXCEPTION 'Decisions must advance the reviewed version exactly once' USING ERRCODE = '23514';
  END IF;
  NEW.updated_at := clock_timestamp();
  IF NEW.status = 'WITHDRAWN' THEN
    NEW.withdrawn_at := NEW.updated_at;
    -- State constraint restricts withdrawal to the requesting officer.
    RETURN NEW;
  END IF;
  IF NEW.decided_by_officer_id IS NULL OR NEW.decided_by_officer_id = OLD.officer_id THEN
    RAISE EXCEPTION 'Another admin must decide this availability request' USING ERRCODE = '23514';
  END IF;
  SELECT role INTO actor_role FROM public.officers
    WHERE id = NEW.decided_by_officer_id FOR SHARE;
  IF actor_role IS DISTINCT FROM 'ADMIN' THEN
    RAISE EXCEPTION 'Current admin role required for an availability decision' USING ERRCODE = '23514';
  END IF;
  NEW.decided_at := NEW.updated_at;
  IF NEW.status = 'ALLOCATED' THEN
    SELECT a.officer_id, a.shift_id, a.starts_at, a.ends_at,
      a.timezone_name, a.revoked_at, s.status AS shift_status,
      s.operating_region_id INTO allocation
      FROM public.staff_shift_assignments a
      JOIN public.staff_shifts s ON s.id = a.shift_id
      WHERE a.id = NEW.allocated_assignment_id FOR SHARE OF s, a;
    IF NOT FOUND OR allocation.shift_id IS DISTINCT FROM NEW.allocated_shift_id
      OR allocation.officer_id IS DISTINCT FROM OLD.officer_id
      OR allocation.revoked_at IS NOT NULL OR allocation.shift_status <> 'SCHEDULED'
      OR allocation.operating_region_id IS DISTINCT FROM OLD.operating_region_id
      OR allocation.timezone_name IS DISTINCT FROM OLD.timezone_name
      OR allocation.starts_at < OLD.available_from OR allocation.ends_at > OLD.available_until
      OR allocation.ends_at <= NEW.decided_at THEN
      RAISE EXCEPTION 'Allocate only a current matching assignment within the offered region and period'
        USING ERRCODE = '23514';
    END IF;
    -- Existing roster exclusion constraint still blocks actual double-booking.
    -- Approval/allocation must NOT create attendance or claim actual duty.
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER staff_extra_shift_request_guard
  BEFORE INSERT OR UPDATE OR DELETE ON public.staff_extra_shift_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_extra_shift_request();

COMMENT ON TABLE public.staff_extra_shift_requests IS
  'Officer availability/extra-shift offers, not attendance. Another current admin must allocate/decline. ALLOCATED is a planning snapshot; subsequent roster cancellation/revocation does not rewrite this decision.';
COMMENT ON TABLE public.staff_extra_shift_history IS
  'Matching APIs must write request changes and one versioned history event together. Not automatic audit of all SQL writers or tamper-proof evidence. No credentials.';
COMMENT ON TABLE public.staff_extra_shift_submissions IS
  'Matching APIs must serialize references, compare actor/operation/normalized payload and replay original result before mutable-state checks. Preserve for delayed retries. No tokens.';

COMMIT;

-- Read-only verification; expect police_app_rebuild_012_test during initial test.
SELECT current_database();
SELECT to_regclass('public.staff_extra_shift_requests') AS extra_shift_requests,
  to_regclass('public.staff_extra_shift_history') AS extra_shift_history,
  to_regclass('public.staff_extra_shift_submissions') AS extra_shift_submissions;
SELECT indexname FROM pg_indexes WHERE schemaname = 'public'
  AND tablename = 'staff_extra_shift_requests' ORDER BY indexname;
SELECT tgname, tgenabled FROM pg_trigger
  WHERE NOT tgisinternal AND tgname = 'staff_extra_shift_request_guard';
-- Do not rerun on duplicate-object errors. No test offers or assignments inserted.
-- API stage must enforce authentication/ownership; caller cannot supply officer ID,
-- server timestamps, approval identity, status, or arbitrary snapshots in its body.
-- Lock officers in sorted UUID order, then shifts/assignments, then request before
-- allocation; commit roster version/history, request version/history and replay
-- result together. Never call an HTTP assignment endpoint inside the transaction.
-- Submitted local clocks must use the selected region's reviewed offset rules.
-- No API, mobile UI, attendance timestamps, pay calculation or automatic expiry
-- is enabled merely by applying this storage migration.
