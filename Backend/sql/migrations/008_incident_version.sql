BEGIN;

ALTER TABLE public.incidents
ADD COLUMN row_version INTEGER NOT NULL DEFAULT 1;

ALTER TABLE public.incidents
ADD CONSTRAINT incidents_row_version_positive
CHECK (row_version > 0);

COMMIT;