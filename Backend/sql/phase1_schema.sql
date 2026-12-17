CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE officers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  police_id TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  badge_number TEXT,
  rank TEXT,
  division TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_number TEXT UNIQUE NOT NULL,
  incident_type TEXT NOT NULL,
  status TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  occurred_at TIMESTAMP NOT NULL,
  reported_by_officer_id UUID REFERENCES officers(id),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_text TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE traffic_stops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stop_number TEXT UNIQUE NOT NULL,
  officer_id UUID NOT NULL REFERENCES officers(id),
  status TEXT NOT NULL,
  stop_reason TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_text TEXT,
  stop_started_at TIMESTAMP NOT NULL DEFAULT NOW(),
  stop_completed_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE citations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citation_number TEXT UNIQUE NOT NULL,
  traffic_stop_id UUID NOT NULL REFERENCES traffic_stops(id),
  violation_code TEXT NOT NULL,
  issue_type TEXT NOT NULL,
  amount_assessed NUMERIC(12,2) NOT NULL,
  amount_outstanding NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'GMD',
  status TEXT NOT NULL,
  issued_at TIMESTAMP NOT NULL DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE backup_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id UUID NOT NULL REFERENCES officers(id),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  requested_at TIMESTAMP NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL,
  notes TEXT
);