-- PostgreSQL schema for the PSU internship system (Neon compatible).
-- Apply once to a new Neon database. Store uploaded file bytes in object storage;
-- keep only the object key and metadata in `attachments`.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE education_level AS ENUM ('ปวช.', 'ปวส.', 'ป.ตรี');
CREATE TYPE staff_role AS ENUM ('coord', 'mentor', 'head', 'admin', 'hr');
CREATE TYPE application_status AS ENUM (
  'PENDING', 'AWAIT_LETTER', 'CONFIRMED', 'TRAINING', 'RETURNED',
  'NOT_ACCEPTED', 'CANCELLED', 'DISQUALIFIED', 'WITHDRAWN', 'NO_SHOW'
);
CREATE TYPE review_decision AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SKIPPED');

CREATE TABLE institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  floor integer NOT NULL CHECK (floor > 0),
  need_access boolean NOT NULL DEFAULT false,
  head_reviews boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE positions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES departments(id),
  name text NOT NULL,
  required_skills text,
  active boolean NOT NULL DEFAULT true,
  UNIQUE (department_id, name)
);

CREATE TABLE position_levels (
  position_id uuid NOT NULL REFERENCES positions(id) ON DELETE CASCADE,
  level education_level NOT NULL,
  faculty_guidance text,
  PRIMARY KEY (position_id, level)
);

CREATE TABLE position_skills (
  position_id uuid NOT NULL REFERENCES positions(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES skills(id),
  sort_order smallint NOT NULL DEFAULT 0,
  PRIMARY KEY (position_id, skill_id)
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_provider text NOT NULL CHECK (identity_provider IN ('psu', 'thaid', 'mock')),
  provider_subject text NOT NULL,
  email text,
  email_verified boolean NOT NULL DEFAULT false,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz,
  UNIQUE (identity_provider, provider_subject)
);
CREATE UNIQUE INDEX users_verified_email_unique ON users (lower(email)) WHERE email_verified AND email IS NOT NULL;

CREATE TABLE staff_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  department_id uuid REFERENCES departments(id),
  active boolean NOT NULL DEFAULT true,
  capacity integer NOT NULL DEFAULT 3 CHECK (capacity >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_roles (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role staff_role NOT NULL,
  PRIMARY KEY (user_id, role)
);

CREATE TABLE staff_positions (
  user_id uuid NOT NULL REFERENCES staff_profiles(user_id) ON DELETE CASCADE,
  position_id uuid NOT NULL REFERENCES positions(id),
  PRIMARY KEY (user_id, position_id)
);

CREATE TABLE system_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_no text NOT NULL UNIQUE,
  owner_id uuid NOT NULL REFERENCES users(id),
  institution_id uuid NOT NULL REFERENCES institutions(id),
  education_level education_level NOT NULL,
  education_type text NOT NULL,
  faculty text NOT NULL,
  major text NOT NULL,
  study_year text NOT NULL,
  applicant_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  coordinator_name text NOT NULL,
  coordinator_email text NOT NULL,
  introduction text NOT NULL DEFAULT '',
  skill_summary text NOT NULL DEFAULT '',
  portfolio_url text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  application_round smallint NOT NULL CHECK (application_round IN (1, 2)),
  status application_status NOT NULL DEFAULT 'PENDING',
  status_reason text,
  consent_at timestamptz NOT NULL,
  notice_version text,
  notice_acknowledged_at timestamptz,
  consent_outcome boolean,
  consent_revoked_at timestamptz,
  group_id uuid,
  assigned_department_id uuid REFERENCES departments(id),
  assigned_mentor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  decided_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
  decided_by_role staff_role,
  due_at timestamptz,
  letter_due_at timestamptz,
  card_confirmed_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
  sent_to_hr_at timestamptz,
  card_returned boolean NOT NULL DEFAULT false,
  reminded_start boolean NOT NULL DEFAULT false,
  reminded_end boolean NOT NULL DEFAULT false,
  reminded_return boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date > start_date)
);
CREATE INDEX applications_owner_idx ON applications(owner_id, created_at DESC);
CREATE INDEX applications_queue_idx ON applications(status, assigned_department_id, created_at);
CREATE INDEX applications_training_dates_idx ON applications(start_date, end_date) WHERE status IN ('CONFIRMED', 'TRAINING');

CREATE TABLE application_ranks (
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  rank smallint NOT NULL CHECK (rank > 0),
  position_id uuid NOT NULL REFERENCES positions(id),
  PRIMARY KEY (application_id, rank),
  UNIQUE (application_id, position_id)
);

CREATE TABLE application_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  rank smallint NOT NULL,
  reviewer_id uuid REFERENCES users(id) ON DELETE SET NULL,
  reviewer_role staff_role NOT NULL CHECK (reviewer_role IN ('mentor', 'head', 'admin')),
  decision review_decision NOT NULL DEFAULT 'PENDING',
  reason text,
  decided_at timestamptz,
  UNIQUE (application_id, rank, reviewer_role),
  FOREIGN KEY (application_id, rank) REFERENCES application_ranks(application_id, rank) ON DELETE CASCADE
);

CREATE TABLE application_status_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  from_status application_status,
  to_status application_status NOT NULL,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_role staff_role,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX application_history_idx ON application_status_history(application_id, created_at DESC);

CREATE TABLE application_transfers (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  from_department_id uuid REFERENCES departments(id),
  to_department_id uuid NOT NULL REFERENCES departments(id),
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  category text NOT NULL,
  file_name text NOT NULL,
  content_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes >= 0),
  object_key text NOT NULL UNIQUE,
  uploaded_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE application_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  reply_date date NOT NULL,
  channel text NOT NULL,
  attachment_id uuid REFERENCES attachments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE return_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid UNIQUE REFERENCES applications(id) ON DELETE CASCADE,
  group_id uuid,
  letter_no text NOT NULL,
  letter_date date NOT NULL,
  attachment_id uuid REFERENCES attachments(id) ON DELETE SET NULL,
  CHECK (num_nonnulls(application_id, group_id) = 1)
);

CREATE TABLE conduct_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  author_id uuid REFERENCES users(id) ON DELETE SET NULL,
  note text NOT NULL,
  removed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE internship_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institutions(id),
  letter_no text NOT NULL,
  letter_date date NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  education_level education_level NOT NULL,
  education_type text NOT NULL,
  department_id uuid REFERENCES departments(id),
  reply_due date NOT NULL,
  letter_attachment_id uuid REFERENCES attachments(id) ON DELETE SET NULL,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  replied boolean NOT NULL DEFAULT false,
  reply_reminded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date > start_date)
);
ALTER TABLE applications ADD CONSTRAINT applications_group_fk
  FOREIGN KEY (group_id) REFERENCES internship_groups(id) ON DELETE SET NULL;
ALTER TABLE return_letters ADD CONSTRAINT return_letters_group_fk
  FOREIGN KEY (group_id) REFERENCES internship_groups(id) ON DELETE CASCADE;

CREATE TABLE group_applications (
  group_id uuid NOT NULL REFERENCES internship_groups(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id, application_id),
  UNIQUE (application_id)
);

CREATE TABLE group_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES internship_groups(id) ON DELETE CASCADE,
  invitee_name text NOT NULL,
  invitee_email text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  claimed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE institution_year_stats (
  institution_id uuid NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  buddhist_year smallint NOT NULL,
  intern_count integer NOT NULL DEFAULT 0 CHECK (intern_count >= 0),
  PRIMARY KEY (institution_id, buddhist_year)
);

CREATE TABLE audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_ref text,
  action text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_created_idx ON audit_log(created_at DESC);

CREATE TABLE email_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipients text[] NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE INDEX email_outbox_pending_idx ON email_outbox(created_at) WHERE status = 'PENDING';

CREATE TABLE application_drafts (
  owner_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data jsonb NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now()
);

-- Seeded settings are intentionally data, so admins can change them without a migration.
INSERT INTO system_settings(key, value) VALUES
  ('reviewDays', '3'), ('replyRemindDays', '3'), ('letterDays', '7'),
  ('startRemindDays', '7'), ('endRemindDays', '7'), ('maxRanks', '4'),
  ('fileMaxMB', '5'), ('retentionMonths', '24'),
  ('applicationOpens', '"2026-12-01"'), ('applicationCloses', '"2027-01-31"'),
  ('round1Opens', '"2026-12-01"'), ('round1Closes', '"2027-01-31"'),
  ('round2Opens', '"2027-02-01"'), ('round2Closes', '"2027-03-31"'),
  ('earliestStart', '"2027-01-01"'), ('latestEnd', '"2027-12-31"')
ON CONFLICT (key) DO NOTHING;
