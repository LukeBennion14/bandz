-- Patient auth: email + password for mobile app signup and login
-- Patients who sign up via the app can log in to submit photos

ALTER TABLE patients ADD COLUMN IF NOT EXISTS email TEXT UNIQUE;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Index for patient login lookup
CREATE INDEX IF NOT EXISTS idx_patients_email ON patients(email) WHERE email IS NOT NULL;
