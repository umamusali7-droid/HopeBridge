-- HopeBridge Relational Database Schema (PostgreSQL)
-- Covers all 11 core tables with primary keys, foreign keys, indexes, and timestamps.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE user_role AS ENUM ('citizen', 'foundation', 'admin');
CREATE TYPE verification_status AS ENUM ('pending', 'approved', 'rejected', 'suspended');
CREATE TYPE assistance_category AS ENUM (
  'emergency_shelter',
  'long_term_shelter',
  'elderly_care',
  'family_accommodation',
  'disability_accessible',
  'general_shelter'
);
CREATE TYPE request_status AS ENUM (
  'Submitted',
  'Under Review',
  'Foundation Matched',
  'Accepted',
  'Additional Information Required',
  'Assistance Arranged',
  'Completed',
  'Rejected',
  'Alternative Support Suggested'
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  phone VARCHAR(30),
  city VARCHAR(100),
  state VARCHAR(100),
  role user_role NOT NULL DEFAULT 'citizen',
  preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  suspension_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_email ON users(email);

CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(180) NOT NULL,
  registration_number VARCHAR(100),
  description TEXT NOT NULL,
  about TEXT,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  address TEXT NOT NULL,
  contact_email VARCHAR(255) NOT NULL,
  contact_phone VARCHAR(30) NOT NULL,
  website VARCHAR(255),
  logo_url TEXT,
  cover_image_url TEXT,
  services assistance_category[] NOT NULL DEFAULT '{}',
  verification_status verification_status NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_organizations_city_state ON organizations(city, state);
CREATE INDEX idx_organizations_verification ON organizations(verification_status);

CREATE TABLE organization_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  document_type VARCHAR(80) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  storage_filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes INTEGER NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE shelters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name VARCHAR(160) NOT NULL,
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  supported_categories assistance_category[] NOT NULL DEFAULT '{}',
  total_capacity INTEGER NOT NULL CHECK (total_capacity >= 0),
  accessibility_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_shelters_org ON shelters(organization_id);
CREATE INDEX idx_shelters_location ON shelters(city, state);

CREATE TABLE shelter_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shelter_id UUID NOT NULL UNIQUE REFERENCES shelters(id) ON DELETE CASCADE,
  available_beds INTEGER NOT NULL CHECK (available_beds >= 0),
  family_units_available INTEGER NOT NULL DEFAULT 0 CHECK (family_units_available >= 0),
  accessible_beds_available INTEGER NOT NULL DEFAULT 0 CHECK (accessible_beds_available >= 0),
  availability_note TEXT,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE assistance_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code VARCHAR(32) UNIQUE NOT NULL,
  citizen_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  person_preferred_name VARCHAR(120),
  age_group VARCHAR(40) NOT NULL,
  gender VARCHAR(40),
  approximate_location TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  assistance_category assistance_category NOT NULL,
  description TEXT NOT NULL,
  preferred_contact_method VARCHAR(60) NOT NULL,
  contact_details VARCHAR(200),
  additional_info TEXT,
  informed_consent_confirmed BOOLEAN NOT NULL CHECK (informed_consent_confirmed = TRUE),
  status request_status NOT NULL DEFAULT 'Submitted',
  matched_organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_requests_citizen ON assistance_requests(citizen_user_id);
CREATE INDEX idx_requests_status ON assistance_requests(status);
CREATE INDEX idx_requests_city_state ON assistance_requests(city, state);
CREATE INDEX idx_requests_code ON assistance_requests(request_code);

CREATE TABLE request_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES assistance_requests(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  shelter_id UUID REFERENCES shelters(id) ON DELETE SET NULL,
  assignment_status request_status NOT NULL DEFAULT 'Foundation Matched',
  availability_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  decision_reason TEXT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  responded_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assignments_org ON request_assignments(organization_id);
CREATE INDEX idx_assignments_request ON request_assignments(request_id);

CREATE TABLE request_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES assistance_requests(id) ON DELETE CASCADE,
  status request_status NOT NULL,
  note TEXT,
  changed_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  changed_by_role VARCHAR(30) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_history_request ON request_status_history(request_id);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  related_entity_type VARCHAR(50),
  related_entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);

CREATE TABLE complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  target_organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  related_request_code VARCHAR(32),
  subject VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'open',
  resolution_note TEXT,
  resolved_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  actor_role VARCHAR(30) NOT NULL,
  action VARCHAR(120) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(120),
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
