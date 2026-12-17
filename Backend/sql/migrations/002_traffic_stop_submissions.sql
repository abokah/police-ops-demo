BEGIN;

CREATE TABLE IF NOT EXISTS traffic_stop_submissions (
  submission_id UUID PRIMARY KEY,
  officer_id UUID NOT NULL REFERENCES officers(id),
  request_payload JSONB NOT NULL,
  result_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
