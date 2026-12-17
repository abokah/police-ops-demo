BEGIN;

CREATE TABLE public.incident_submissions (
  submission_id UUID PRIMARY KEY,
  officer_id UUID NOT NULL REFERENCES public.officers(id),
  incident_id UUID NOT NULL REFERENCES public.incidents(id),
  request_payload JSONB NOT NULL,
  result_payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX incident_submissions_officer_created_idx
ON public.incident_submissions (officer_id, created_at DESC);

COMMIT;