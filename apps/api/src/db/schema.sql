-- ARC MINDS — PostgreSQL schema
-- Run: psql compliance < apps/api/src/db/schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE officers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE inspections (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status      TEXT NOT NULL DEFAULT 'processing',
              -- processing | compliant | non_compliant | needs_review
  image_path  TEXT NOT NULL,
  created_by  UUID REFERENCES officers(id),
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE declarations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id UUID REFERENCES inspections(id) ON DELETE CASCADE,
  field_name    TEXT NOT NULL,
              -- e.g. 'mrp', 'net_quantity', 'mfg_date', 'expiry_date'
  raw_value     TEXT,
  bounding_box  JSONB,
              -- { x, y, w, h }
  confidence    NUMERIC,
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE rule_results (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id UUID REFERENCES inspections(id) ON DELETE CASCADE,
  rule_id       TEXT NOT NULL,
              -- references /rules/legal-metrology-2011.json
  passed        BOOLEAN NOT NULL,
  severity      TEXT,
              -- info | warning | violation
  reason        TEXT,
  declaration_id UUID REFERENCES declarations(id),
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE officer_reviews (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id UUID REFERENCES inspections(id) ON DELETE CASCADE,
  officer_id    UUID REFERENCES officers(id),
  decision      TEXT NOT NULL,
              -- accepted | overridden
  note          TEXT,
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- Indexes for common query patterns
CREATE INDEX idx_inspections_created_by ON inspections(created_by);
CREATE INDEX idx_inspections_status ON inspections(status);
CREATE INDEX idx_declarations_inspection_id ON declarations(inspection_id);
CREATE INDEX idx_rule_results_inspection_id ON rule_results(inspection_id);
