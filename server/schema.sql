-- BANDZ MVP schema for PostgreSQL
-- Run with: psql -U postgres -d bandz -f server/schema.sql

-- Practices (one per ortho office for MVP)
-- practice_code: unique code patients use to join this practice
CREATE TABLE IF NOT EXISTS practices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  practice_code TEXT UNIQUE NOT NULL
);

-- Orthodontists (login with email + password)
CREATE TABLE IF NOT EXISTS orthodontists (
  id TEXT PRIMARY KEY,
  practice_id TEXT NOT NULL REFERENCES practices(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  password_hash TEXT NOT NULL
);

-- Patients (belong to a practice)
CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  practice_id TEXT NOT NULL REFERENCES practices(id),
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  created_at DATE NOT NULL,
  start_date DATE,
  dob DATE,
  notes TEXT,
  contact TEXT
);

-- Daily prompts: 3 per patient per day (Morning=1, Midday=2, Evening=3)
CREATE TABLE IF NOT EXISTS daily_prompts (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  date DATE NOT NULL,
  slot INT NOT NULL CHECK (slot IN (1, 2, 3)),
  notification_sent_at TIMESTAMPTZ NOT NULL,
  submission_deadline_at TIMESTAMPTZ NOT NULL,
  UNIQUE (patient_id, date, slot)
);

CREATE INDEX IF NOT EXISTS idx_daily_prompts_patient_date ON daily_prompts(patient_id, date);

-- Photo submissions (one per prompt, optional if patient didn't submit)
CREATE TABLE IF NOT EXISTS photo_submissions (
  id TEXT PRIMARY KEY,
  daily_prompt_id TEXT NOT NULL REFERENCES daily_prompts(id) UNIQUE,
  image_url TEXT,
  submitted_at TIMESTAMPTZ,
  is_on_time BOOLEAN,
  reviewed_by TEXT REFERENCES orthodontists(id),
  band_present BOOLEAN,
  review_note TEXT
);

CREATE INDEX IF NOT EXISTS idx_photo_submissions_prompt ON photo_submissions(daily_prompt_id);
