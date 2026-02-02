/**
 * Mock data for BANDZ MVP.
 * Schema: Orthodontist, Patient, DailyPrompt, PhotoSubmission.
 * In a real app this would come from an API.
 */

const PRACTICE_ID = 'practice-1';
const ORTHO_ID = 'ortho-1';

// One orthodontist for MVP
export const orthodontist = {
  id: ORTHO_ID,
  name: 'Dr. Edwin Bennion',
  email: 'dr.bennion@bandz.demo',
  practice_id: PRACTICE_ID,
};

// Practice name for display
export const practice = {
  id: PRACTICE_ID,
  name: 'Bennion Orthodontics',
};

// Patients (active/paused, created_at)
const patientIds = [
  'patient-1', 'patient-2', 'patient-3', 'patient-4', 'patient-5',
  'patient-6', 'patient-7', 'patient-8',
];
const patientNames = [
  'Bryce Peterson', 'Emilu Cho', 'Kenzie Schwartz', 'Claudia Merrill',
  'Kevin Wu', 'Calvin Davis', 'Angela Brace', 'Terrance Gray',
];
const patientStatuses = ['active', 'active', 'active', 'active', 'active', 'active', 'paused', 'active'];

export const patients = patientIds.map((id, i) => ({
  id,
  practice_id: PRACTICE_ID,
  name: patientNames[i],
  status: patientStatuses[i],
  created_at: '2024-03-24',
  start_date: '2024-03-24',
  dob: null,
  notes: '',
  contact: null,
}));

// Slots: 1 = Morning (8–10), 2 = Midday (12–3), 3 = Evening (7–9)
const SLOT_NAMES = { 1: 'Morning', 2: 'Midday', 3: 'Evening' };
export { SLOT_NAMES };

const ON_TIME_MINUTES = 5;

// Generate dates for last 30 days + today
function getDateStrings(daysBack = 30) {
  const out = [];
  const today = new Date();
  for (let i = 0; i <= daysBack; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

// Build daily prompts: 3 per patient per day
function buildDailyPrompts() {
  const prompts = [];
  const dates = getDateStrings(30);
  patientIds.forEach((patientId) => {
    dates.forEach((date) => {
      [1, 2, 3].forEach((slot) => {
        // Random notification time within window (simplified: fixed hour for demo)
        const sentAt = new Date(`${date}T09:00:00`);
        if (slot === 2) sentAt.setHours(13, 0, 0, 0);
        if (slot === 3) sentAt.setHours(19, 0, 0, 0);
        const deadline = new Date(sentAt.getTime() + ON_TIME_MINUTES * 60 * 1000);
        prompts.push({
          id: `prompt-${patientId}-${date}-${slot}`,
          patient_id: patientId,
          date,
          slot,
          notification_sent_at: sentAt.toISOString(),
          submission_deadline_at: deadline.toISOString(),
        });
      });
    });
  });
  return prompts;
}

// Build photo submissions: subset of prompts have submissions (some on-time, some late)
function buildSubmissions(prompts) {
  const submissions = [];
  prompts.forEach((p) => {
    // ~70% of prompts have a submission; of those, ~80% on-time
    if (Math.random() > 0.7) return;
    const sentAt = new Date(p.notification_sent_at);
    const deadline = new Date(p.submission_deadline_at);
    const isOnTime = Math.random() < 0.8;
    const submittedAt = isOnTime
      ? new Date(sentAt.getTime() + 2 * 60 * 1000)
      : new Date(deadline.getTime() + 15 * 60 * 1000);
    const reviewed = Math.random() < 0.6;
    submissions.push({
      id: `sub-${p.id}`,
      daily_prompt_id: p.id,
      image_url: null, // placeholder; could be a demo image URL
      submitted_at: submittedAt.toISOString(),
      is_on_time: submittedAt <= deadline,
      reviewed_by: reviewed ? ORTHO_ID : null,
      band_present: reviewed ? Math.random() < 0.85 : null,
      review_note: reviewed && Math.random() < 0.3 ? 'Looks good' : null,
    });
  });
  return submissions;
}

// Deterministic seed for reproducible mock data
function seededRandom(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function buildDeterministicSubmissions(prompts) {
  const submissions = [];
  prompts.forEach((p, idx) => {
    const seed = p.patient_id.length + p.date.split('-').reduce((a, b) => a + parseInt(b, 10), 0) + p.slot + idx;
    if (seededRandom(seed) > 0.35) {
      const sentAt = new Date(p.notification_sent_at);
      const deadline = new Date(p.submission_deadline_at);
      const onTime = seededRandom(seed + 1) < 0.75;
      const submittedAt = onTime
        ? new Date(sentAt.getTime() + 2 * 60 * 1000)
        : new Date(deadline.getTime() + 10 * 60 * 1000);
      const reviewed = seededRandom(seed + 2) < 0.55;
      submissions.push({
        id: `sub-${p.id}`,
        daily_prompt_id: p.id,
        image_url: null,
        submitted_at: submittedAt.toISOString(),
        is_on_time: submittedAt <= deadline,
        reviewed_by: reviewed ? ORTHO_ID : null,
        band_present: reviewed ? seededRandom(seed + 3) < 0.9 : null,
        review_note: reviewed && seededRandom(seed + 4) < 0.25 ? 'Looks good' : null,
      });
    }
  });
  return submissions;
}

const dailyPrompts = buildDailyPrompts();
export const photoSubmissions = buildDeterministicSubmissions(dailyPrompts);
export const dailyPromptsList = dailyPrompts;

export const PHOTO_WINDOWS = {
  morning: '8–10am',
  midday: '12–3pm',
  evening: '7–9pm',
};
export const ON_TIME_THRESHOLD_MINUTES = ON_TIME_MINUTES;
