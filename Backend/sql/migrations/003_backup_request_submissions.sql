BEGIN;

ALTER TABLE public.backup_requests
ADD COLUMN IF NOT EXISTS client_created_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS received_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.backup_request_submissions (
  submission_id UUID PRIMARY KEY,
  officer_id UUID NOT NULL REFERENCES public.officers(id),
  request_payload JSONB NOT NULL,
  backup_request_id UUID NOT NULL REFERENCES public.backup_requests(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;