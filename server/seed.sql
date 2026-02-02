-- BANDZ MVP seed data
-- Run after schema: psql -U postgres -d bandz -f server/seed.sql
-- Uses plain password 'demo' for orthodontist (MVP only).

INSERT INTO practices (id, name, practice_code) VALUES
  ('practice-1', 'Bennion Orthodontics', 'BENNION')
ON CONFLICT (id) DO NOTHING;

INSERT INTO orthodontists (id, practice_id, name, email, password_hash) VALUES
  ('ortho-1', 'practice-1', 'Dr. Edwin Bennion', 'dr.bennion@bandz.demo', 'demo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO patients (id, practice_id, name, status, created_at, start_date, notes) VALUES
  ('patient-1', 'practice-1', 'Bryce Peterson', 'active', '2024-03-24', '2024-03-24', ''),
  ('patient-2', 'practice-1', 'Emilu Cho', 'active', '2024-03-24', '2024-03-24', ''),
  ('patient-3', 'practice-1', 'Kenzie Schwartz', 'active', '2024-03-24', '2024-03-24', ''),
  ('patient-4', 'practice-1', 'Claudia Merrill', 'active', '2024-03-24', '2024-03-24', ''),
  ('patient-5', 'practice-1', 'Kevin Wu', 'active', '2024-03-24', '2024-03-24', ''),
  ('patient-6', 'practice-1', 'Calvin Davis', 'active', '2024-03-24', '2024-03-24', ''),
  ('patient-7', 'practice-1', 'Angela Brace', 'paused', '2024-03-24', '2024-03-24', ''),
  ('patient-8', 'practice-1', 'Terrance Gray', 'active', '2024-03-24', '2024-03-24', '')
ON CONFLICT (id) DO NOTHING;

-- Daily prompts: 3 per patient per day for last 30 days
-- Slot 1 = Morning (9:00), 2 = Midday (13:00), 3 = Evening (19:00). Deadline = sent + 5 min.
INSERT INTO daily_prompts (id, patient_id, date, slot, notification_sent_at, submission_deadline_at)
SELECT
  'prompt-' || p.id || '-' || d::date || '-' || s.slot,
  p.id,
  d::date,
  s.slot,
  (d + (CASE s.slot WHEN 1 THEN time '09:00' WHEN 2 THEN time '13:00' ELSE time '19:00' END)) AT TIME ZONE 'UTC',
  (d + (CASE s.slot WHEN 1 THEN time '09:05' WHEN 2 THEN time '13:05' ELSE time '19:05' END)) AT TIME ZONE 'UTC'
FROM patients p
CROSS JOIN generate_series(CURRENT_DATE - 30, CURRENT_DATE, '1 day'::interval) d
CROSS JOIN (SELECT 1 AS slot UNION ALL SELECT 2 UNION ALL SELECT 3) s
ON CONFLICT (id) DO NOTHING;

-- Photo submissions: ~70% of prompts get a submission (deterministic by id hash)
-- Some on-time, some late; some reviewed with band_present true/false.
INSERT INTO photo_submissions (id, daily_prompt_id, submitted_at, is_on_time, reviewed_by, band_present, review_note)
SELECT
  'sub-' || dp.id,
  dp.id,
  dp.notification_sent_at + (CASE WHEN (abs(hashtext(dp.id)) % 10) < 8 THEN interval '2 min' ELSE interval '12 min' END),
  (abs(hashtext(dp.id)) % 10) < 8,
  CASE WHEN (abs(hashtext(dp.id)) % 10) < 6 THEN 'ortho-1'::TEXT ELSE NULL END,
  CASE WHEN (abs(hashtext(dp.id)) % 10) < 6 THEN (abs(hashtext(dp.id)) % 10) < 5 ELSE NULL END,
  CASE WHEN (abs(hashtext(dp.id)) % 10) < 6 AND (abs(hashtext(dp.id)) % 4) = 0 THEN 'Looks good' ELSE NULL END
FROM daily_prompts dp
WHERE (abs(hashtext(dp.id)) % 100) < 70
ON CONFLICT (id) DO NOTHING;
