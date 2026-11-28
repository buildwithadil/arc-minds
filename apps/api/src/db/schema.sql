-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Departments: government organisational units
CREATE TABLE IF NOT EXISTS departments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  state      TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Officers: application users (inspectors / supervisors / admins)
CREATE TABLE IF NOT EXISTS officers (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT NOT NULL,
  email             TEXT UNIQUE NOT NULL,
  password_hash     TEXT NOT NULL,
  role              TEXT NOT NULL DEFAULT 'officer',
  department_id     UUID REFERENCES departments(id),
  is_active         BOOLEAN NOT NULL DEFAULT true,
  last_login        TIMESTAMPTZ,
  failed_attempts   INT NOT NULL DEFAULT 0,
  locked_until      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT now()
);

-- Sessions: server-side session store for HTTP-only cookie auth
CREATE TABLE IF NOT EXISTS sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id      UUID NOT NULL REFERENCES officers(id) ON DELETE CASCADE,
  token_hash      TEXT UNIQUE NOT NULL,
  expires_at      TIMESTAMPTZ NOT NULL,
  revoked         BOOLEAN NOT NULL DEFAULT false,
  user_agent      TEXT,
  ip_address      INET,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Inspections: one row per label image submitted
CREATE TABLE IF NOT EXISTS inspections (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status              TEXT NOT NULL DEFAULT 'processing',
  image_path          TEXT NOT NULL,
  product_name        TEXT,
  product_category    TEXT,
  barcode             TEXT,
  notes               TEXT,
  processing_time_ms  INT,
  created_by          UUID NOT NULL REFERENCES officers(id),
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

-- Declarations: extracted field values from an image
CREATE TABLE IF NOT EXISTS declarations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id   UUID NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  field_name      TEXT,
  raw_value       TEXT,
  bounding_box    JSONB,
  confidence      NUMERIC,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Rule results: one row per rule per inspection
CREATE TABLE IF NOT EXISTS rule_results (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id   UUID NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  rule_id         TEXT,
  passed          BOOLEAN NOT NULL,
  severity        TEXT,
  reason          TEXT,
  declaration_id  UUID REFERENCES declarations(id),
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Officer reviews: manual override record
CREATE TABLE IF NOT EXISTS officer_reviews (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id   UUID NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  officer_id      UUID NOT NULL REFERENCES officers(id),
  decision        TEXT NOT NULL,
  note            TEXT,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Audit logs: immutable record of all significant actions
CREATE TABLE IF NOT EXISTS audit_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id   UUID REFERENCES officers(id),
  action       TEXT NOT NULL,
  resource     TEXT,
  metadata     JSONB,
  ip_address   INET,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_officer_id ON sessions(officer_id);
CREATE INDEX IF NOT EXISTS idx_inspections_created_by ON inspections(created_by);
CREATE INDEX IF NOT EXISTS idx_inspections_status ON inspections(status);
CREATE INDEX IF NOT EXISTS idx_inspections_created_at ON inspections(created_at);
CREATE INDEX IF NOT EXISTS idx_declarations_inspection_id ON declarations(inspection_id);
CREATE INDEX IF NOT EXISTS idx_rule_results_inspection_id ON rule_results(inspection_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_officer_id ON audit_logs(officer_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_officers_department ON officers(department_id);
