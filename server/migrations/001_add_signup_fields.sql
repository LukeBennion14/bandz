-- Add practice_code (for patients to join) and orthodontist phone
ALTER TABLE practices ADD COLUMN IF NOT EXISTS practice_code TEXT;
UPDATE practices SET practice_code = COALESCE(practice_code, CASE id WHEN 'practice-1' THEN 'BENNION' ELSE id END) WHERE practice_code IS NULL;
ALTER TABLE practices ALTER COLUMN practice_code SET NOT NULL;

ALTER TABLE orthodontists ADD COLUMN IF NOT EXISTS phone TEXT;
