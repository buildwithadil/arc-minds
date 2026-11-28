-- Run this if upgrading from initial schema (adds new columns/tables)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='officers' AND column_name='role') THEN
    ALTER TABLE officers ADD COLUMN role TEXT NOT NULL DEFAULT 'officer';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='officers' AND column_name='department_id') THEN
    ALTER TABLE officers ADD COLUMN department_id UUID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='officers' AND column_name='is_active') THEN
    ALTER TABLE officers ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='officers' AND column_name='last_login') THEN
    ALTER TABLE officers ADD COLUMN last_login TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='officers' AND column_name='failed_attempts') THEN
    ALTER TABLE officers ADD COLUMN failed_attempts INT NOT NULL DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='officers' AND column_name='locked_until') THEN
    ALTER TABLE officers ADD COLUMN locked_until TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='inspections' AND column_name='product_name') THEN
    ALTER TABLE inspections ADD COLUMN product_name TEXT;
    ALTER TABLE inspections ADD COLUMN product_category TEXT;
    ALTER TABLE inspections ADD COLUMN barcode TEXT;
    ALTER TABLE inspections ADD COLUMN notes TEXT;
    ALTER TABLE inspections ADD COLUMN processing_time_ms INT;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS departments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  state      TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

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

CREATE TABLE IF NOT EXISTS audit_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id   UUID REFERENCES officers(id),
  action       TEXT NOT NULL,
  resource     TEXT,
  metadata     JSONB,
  ip_address   INET,
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_officer_id ON sessions(officer_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_officer_id ON audit_logs(officer_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_officers_department ON officers(department_id);
CREATE INDEX IF NOT EXISTS idx_inspections_created_at ON inspections(created_at);
