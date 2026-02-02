-- Schedule slots: practice-level notification times per day
-- Slot 1 = Morning (8-10am), 2 = Midday (12-3pm), 3 = Evening (7-9pm)
CREATE TABLE IF NOT EXISTS schedule_slots (
  id TEXT PRIMARY KEY,
  practice_id TEXT NOT NULL REFERENCES practices(id),
  date DATE NOT NULL,
  slot INT NOT NULL CHECK (slot IN (1, 2, 3)),
  notification_time TIME NOT NULL,
  UNIQUE (practice_id, date, slot)
);

CREATE INDEX IF NOT EXISTS idx_schedule_slots_practice_date ON schedule_slots(practice_id, date);
