-- Police Operations Platform
-- Migration 001: lookup tables and baseline seeds
-- PostgreSQL. Run against police_app using pgAdmin Query Tool.
-- Back up an existing database before applying migrations.
-- This creates lookup tables only, not the full operational schema.
-- Re-runnable for the schemas shown below: existing codes are NOT overwritten.
-- CREATE TABLE IF NOT EXISTS does not repair an incompatible existing schema.
-- If a statement fails, run ROLLBACK before retrying in the same session.
-- No foreign keys are added to operational tables by this migration.
-- No API, picker, validator, or workflow transition logic is changed here.
--
-- IMPORTANT: violation fines and points below are DEMONSTRATION VALUES,
-- not verified Gambian legal schedules. Do not use for live enforcement.
-- New environments receive baseline demo amounts; existing SQL-edited amounts
-- (including any later SPD-001 changes) are preserved.
-- Codes are durable identifiers. Change labels/order or deactivate codes;
-- do not rename/delete codes already used by historical records.
-- Backup status and dispatch status are separate concepts here. Creating
-- dispatch_status_lookup does not add a dispatch-state field to any record.

BEGIN;
SET LOCAL search_path TO public;

CREATE TABLE IF NOT EXISTS incident_party_roles (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS incident_status_lookup (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS backup_status_lookup (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS backup_severity_lookup (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS dispatch_status_lookup (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS violation_codes (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  description TEXT,
  default_fine_amount NUMERIC(12,2) NOT NULL DEFAULT 0
    CHECK (default_fine_amount >= 0),
  currency TEXT NOT NULL DEFAULT 'GMD',
  points INTEGER CHECK (points IS NULL OR points >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO incident_party_roles (code, label, sort_order, active) VALUES
  ('REPORTER', 'Reporter', 1, TRUE),
  ('WITNESS', 'Witness', 2, TRUE),
  ('VICTIM', 'Victim', 3, TRUE),
  ('SUSPECT', 'Suspect', 4, TRUE),
  ('DRIVER', 'Driver', 5, TRUE),
  ('OTHER', 'Other', 6, TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO incident_status_lookup (code, label, sort_order, active) VALUES
  ('DRAFT', 'Draft', 1, TRUE),
  ('SUBMITTED', 'Submitted', 2, TRUE),
  ('UNDER_REVIEW', 'Under Review', 3, TRUE),
  ('APPROVED', 'Approved', 4, TRUE),
  ('REJECTED', 'Rejected', 5, TRUE),
  ('CLOSED', 'Closed', 6, TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO backup_status_lookup (code, label, sort_order, active) VALUES
  ('OPEN', 'Open', 1, TRUE),
  ('ACKNOWLEDGED', 'Acknowledged', 2, TRUE),
  ('EN_ROUTE', 'En Route', 3, TRUE),
  ('ARRIVED', 'Arrived', 4, TRUE),
  ('CLOSED', 'Closed', 5, TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO backup_severity_lookup (code, label, sort_order, active) VALUES
  ('LOW', 'Low', 1, TRUE),
  ('MEDIUM', 'Medium', 2, TRUE),
  ('HIGH', 'High', 3, TRUE),
  ('CRITICAL', 'Critical', 4, TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO dispatch_status_lookup (code, label, sort_order, active) VALUES
  ('NEW', 'New', 1, TRUE),
  ('TRIAGED', 'Triaged', 2, TRUE),
  ('ASSIGNED', 'Assigned', 3, TRUE),
  ('RESPONDING', 'Responding', 4, TRUE),
  ('ON_SCENE', 'On Scene', 5, TRUE),
  ('RESOLVED', 'Resolved', 6, TRUE),
  ('CLOSED', 'Closed', 7, TRUE)
ON CONFLICT (code) DO NOTHING;

-- Demo-only baseline violation seeds.
INSERT INTO violation_codes (
  code, label, description, default_fine_amount,
  currency, points, sort_order, active
) VALUES
  ('SPD-001', 'Speeding', 'DEMO: exceeding speed limit',
   500.00, 'GMD', 2, 1, TRUE),
  ('LIC-001', 'No Valid License', 'DEMO: driver has no valid license',
   1000.00, 'GMD', 3, 2, TRUE),
  ('REG-001', 'Registration Violation', 'DEMO: vehicle registration issue',
   300.00, 'GMD', 1, 3, TRUE)
ON CONFLICT (code) DO NOTHING;

COMMIT;

-- Verification: display actual database values after migration.
SELECT 'incident_party_roles' AS lookup_table, code, label, sort_order, active
FROM public.incident_party_roles
UNION ALL
SELECT 'incident_status_lookup', code, label, sort_order, active
FROM public.incident_status_lookup
UNION ALL
SELECT 'backup_status_lookup', code, label, sort_order, active
FROM public.backup_status_lookup
UNION ALL
SELECT 'backup_severity_lookup', code, label, sort_order, active
FROM public.backup_severity_lookup
UNION ALL
SELECT 'dispatch_status_lookup', code, label, sort_order, active
FROM public.dispatch_status_lookup
ORDER BY lookup_table, sort_order, code;

SELECT code, label, default_fine_amount, currency, points, sort_order, active
FROM public.violation_codes
ORDER BY sort_order, code;

-- Future approved changes should be separate versioned migrations, e.g.
-- UPDATE public.incident_party_roles
-- SET label = 'Reporting Person' WHERE code = 'REPORTER';
-- UPDATE public.incident_party_roles
-- SET active = FALSE WHERE code = 'OTHER';
-- Deactivation must not hide historical roles from detail screens.
-- New assignments should validate active codes on the backend; unchanged
-- historical values must remain readable. Status ordering is not a state
-- transition policy: authorized transitions still require backend rules.
