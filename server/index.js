/**
 * BANDZ API server — connects to PostgreSQL and exposes the same API the frontend expects.
 * Requires DATABASE_URL and PORT in .env (see .env.example).
 */

import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import pool from './db.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

const SLOT_NAMES = { 1: 'Morning', 2: 'Midday', 3: 'Evening' };

// MVP: simple auth — send X-Ortho-Id or X-Patient-Id after login (no JWT yet)
function getOrthoId(req) {
  return req.headers['x-ortho-id'] || null;
}

function getPatientId(req) {
  return req.headers['x-patient-id'] || null;
}

// ---- POST /api/signup ----
app.post('/api/signup', async (req, res) => {
  try {
    const { name, email, phone, password, isOrthodontist, practiceCode } = req.body || {};
    if (!name || !email || !password || !practiceCode) {
      return res.status(400).json({ error: 'Name, email, password, and practice code are required' });
    }
    if (!isOrthodontist) {
      return res.status(400).json({ error: 'You must confirm you are an orthodontist to sign up' });
    }
    const code = String(practiceCode).trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(code)) {
      return res.status(400).json({ error: 'Practice code must be 3–20 letters/numbers (e.g. BENNION)' });
    }
    const existing = await pool.query('SELECT 1 FROM practices WHERE practice_code = $1', [code]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'That practice code is already taken' });
    }
    const emailCheck = await pool.query('SELECT 1 FROM orthodontists WHERE email = $1', [email.trim()]);
    if (emailCheck.rows.length > 0) {
      return res.status(400).json({ error: 'An account with that email already exists' });
    }
    const practiceId = 'practice-' + crypto.randomUUID().slice(0, 8);
    const orthoId = 'ortho-' + crypto.randomUUID().slice(0, 8);
    const practiceName = (name || '').trim() ? `${name.trim()}'s Practice` : `Practice ${code}`;
    await pool.query(
      'INSERT INTO practices (id, name, practice_code) VALUES ($1, $2, $3)',
      [practiceId, practiceName, code]
    );
    await pool.query(
      'INSERT INTO orthodontists (id, practice_id, name, email, phone, password_hash) VALUES ($1, $2, $3, $4, $5, $6)',
      [orthoId, practiceId, (name || '').trim(), email.trim(), (phone || '').trim() || null, password]
    );
    res.status(201).json({
      orthodontist: {
        id: orthoId,
        practice_id: practiceId,
        name: (name || '').trim(),
        email: email.trim(),
        practice_code: code,
      },
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: err.message || 'Sign up failed' });
  }
});

// ---- POST /api/login ----
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }
  const r = await pool.query(
    'SELECT id, practice_id, name, email FROM orthodontists WHERE email = $1 AND password_hash = $2',
    [email, password]
  );
  if (r.rows.length === 0) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const row = r.rows[0];
  res.json({
    orthodontist: {
      id: row.id,
      practice_id: row.practice_id,
      name: row.name,
      email: row.email,
    },
  });
});

// ---- POST /api/patients/signup (mobile app: patient joins practice with code) ----
app.post('/api/patients/signup', async (req, res) => {
  try {
    const { practiceCode, name, email, password, phone, dob } = req.body || {};
    if (!practiceCode || !name || !email || !password) {
      return res.status(400).json({ error: 'Practice code, name, email, and password are required' });
    }
    const code = String(practiceCode).trim().toUpperCase();
    const practice = await pool.query('SELECT id FROM practices WHERE practice_code = $1', [code]);
    if (practice.rows.length === 0) {
      return res.status(404).json({ error: 'Practice not found. Check your practice code.' });
    }
    const practiceId = practice.rows[0].id;
    const existing = await pool.query('SELECT 1 FROM patients WHERE email = $1', [email.trim()]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'An account with that email already exists' });
    }
    const patientId = 'patient-' + crypto.randomUUID().slice(0, 8);
    const today = new Date().toISOString().slice(0, 10);
    await pool.query(
      `INSERT INTO patients (id, practice_id, name, status, created_at, start_date, dob, contact, email, password_hash)
       VALUES ($1, $2, $3, 'active', $4, $5, $6, $7, $8, $9)`,
      [
        patientId,
        practiceId,
        (name || '').trim(),
        today,
        today,
        dob || null,
        (phone || '').trim() || null,
        email.trim(),
        password,
      ]
    );
    res.status(201).json({
      patient: {
        id: patientId,
        practice_id: practiceId,
        name: (name || '').trim(),
        email: email.trim(),
      },
    });
  } catch (err) {
    console.error('Patient signup error:', err);
    res.status(500).json({ error: err.message || 'Sign up failed' });
  }
});

// ---- POST /api/patients/login (mobile app: patient logs in) ----
app.post('/api/patients/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }
  const r = await pool.query(
    `SELECT id, practice_id, name, email, status FROM patients
     WHERE email = $1 AND password_hash = $2`,
    [email.trim(), password]
  );
  if (r.rows.length === 0) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const row = r.rows[0];
  res.json({
    patient: {
      id: row.id,
      practice_id: row.practice_id,
      name: row.name,
      email: row.email,
      status: row.status,
    },
  });
});

// ---- POST /api/patients/photo (mobile app: patient submits photo for a slot) ----
app.post('/api/patients/photo', async (req, res) => {
  const patientId = getPatientId(req);
  if (!patientId) return res.status(401).json({ error: 'X-Patient-Id required' });

  const { date, slot, imageUrl } = req.body || {};
  if (!date || !slot || !imageUrl) {
    return res.status(400).json({ error: 'date, slot, and imageUrl required' });
  }
  if (![1, 2, 3].includes(Number(slot))) {
    return res.status(400).json({ error: 'slot must be 1 (Morning), 2 (Midday), or 3 (Evening)' });
  }

  const patient = await pool.query(
    'SELECT id, practice_id FROM patients WHERE id = $1 AND password_hash IS NOT NULL',
    [patientId]
  );
  if (patient.rows.length === 0) {
    return res.status(401).json({ error: 'Invalid or inactive patient' });
  }
  const practiceId = patient.rows[0].practice_id;

  // Find or create daily_prompt
  const promptId = `prompt-${patientId}-${date}-${slot}`;
  let prompt = await pool.query(
    'SELECT id, notification_sent_at, submission_deadline_at FROM daily_prompts WHERE id = $1',
    [promptId]
  );

  if (prompt.rows.length === 0) {
    // Create prompt: get schedule or use defaults
    const sched = await pool.query(
      'SELECT notification_time FROM schedule_slots WHERE practice_id = $1 AND date = $2 AND slot = $3',
      [practiceId, date, slot]
    );
    const defaultTimes = { 1: '09:00', 2: '13:00', 3: '19:00' };
    let timeStr = defaultTimes[slot];
    if (sched.rows[0]?.notification_time) {
      const t = sched.rows[0].notification_time;
      timeStr = typeof t === 'string' ? t.slice(0, 5) : `${String(t.hours ?? 9).padStart(2, '0')}:${String(t.minutes ?? 0).padStart(2, '0')}`;
    }
    const [h, m] = timeStr.split(':').map(Number);
    const notifAt = new Date(`${date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`);
    const deadlineAt = new Date(notifAt.getTime() + 2 * 60 * 60 * 1000); // 2 hours after
    await pool.query(
      `INSERT INTO daily_prompts (id, patient_id, date, slot, notification_sent_at, submission_deadline_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [promptId, patientId, date, slot, notifAt, deadlineAt]
    );
    prompt = await pool.query(
      'SELECT id, notification_sent_at, submission_deadline_at FROM daily_prompts WHERE id = $1',
      [promptId]
    );
  }

  const row = prompt.rows[0];
  const now = new Date();
  const deadline = new Date(row.submission_deadline_at);
  const isOnTime = now <= deadline;

  const subId = `sub-${promptId}`;
  await pool.query(
    `INSERT INTO photo_submissions (id, daily_prompt_id, image_url, submitted_at, is_on_time)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (daily_prompt_id) DO UPDATE SET image_url = $3, submitted_at = $4, is_on_time = $5`,
    [subId, promptId, imageUrl, now, isOnTime]
  );

  res.json({ ok: true, isOnTime });
});

// ---- GET /api/dashboard/stats ----
app.get('/api/dashboard/stats', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });

  const today = new Date().toISOString().slice(0, 10);
  const ortho = await pool.query('SELECT practice_id FROM orthodontists WHERE id = $1', [orthoId]);
  if (ortho.rows.length === 0) return res.status(401).json({ error: 'Invalid ortho' });
  const practiceId = ortho.rows[0].practice_id;

  const patients = await pool.query(
    "SELECT id FROM patients WHERE practice_id = $1 AND status = 'active'",
    [practiceId]
  );
  const patientIds = patients.rows.map((p) => p.id);
  const patientsMonitored = patientIds.length;
  if (patientsMonitored === 0) {
    return res.json({
      patientsMonitored: 0,
      compliancePct: 0,
      onTimePct: 0,
      unreviewedCount: 0,
      patientsFlagged: 0,
    });
  }

  const prompts = await pool.query(
    `SELECT dp.id, dp.patient_id,
        ps.id AS sub_id, ps.submitted_at, ps.is_on_time, ps.reviewed_by, ps.band_present
     FROM daily_prompts dp
     LEFT JOIN photo_submissions ps ON ps.daily_prompt_id = dp.id
     WHERE dp.patient_id = ANY($1) AND dp.date = $2`,
    [patientIds, today]
  );

  let totalReceived = 0, totalOnTime = 0, totalReviewed = 0, bandPresentCount = 0, unreviewedCount = 0;
  const byPatient = {};
  patientIds.forEach((id) => { byPatient[id] = { received: 0, onTime: 0, unreviewed: 0 }; });

  prompts.rows.forEach((row) => {
    const hasSub = row.sub_id != null;
    if (hasSub) {
      totalReceived++;
      if (row.is_on_time) totalOnTime++;
      if (row.reviewed_by != null) {
        totalReviewed++;
        if (row.band_present) bandPresentCount++;
      } else unreviewedCount++;
      byPatient[row.patient_id].received++;
      if (row.is_on_time) byPatient[row.patient_id].onTime++;
      if (row.reviewed_by == null) byPatient[row.patient_id].unreviewed++;
    } else {
      unreviewedCount++;
      byPatient[row.patient_id].unreviewed++;
    }
  });

  let patientsFlagged = 0;
  patientIds.forEach((id) => {
    const p = byPatient[id];
    if (p.received < 3 || p.onTime < 2) patientsFlagged++;
  });

  const compliancePct = totalReviewed > 0 ? Math.round((bandPresentCount / totalReviewed) * 100) : 0;
  const onTimePct = totalReceived > 0 ? Math.round((totalOnTime / totalReceived) * 100) : 0;

  res.json({
    patientsMonitored,
    compliancePct,
    onTimePct,
    unreviewedCount,
    patientsFlagged,
  });
});

// ---- GET /api/dashboard/patients ----
app.get('/api/dashboard/patients', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });

  const ortho = await pool.query('SELECT practice_id FROM orthodontists WHERE id = $1', [orthoId]);
  if (ortho.rows.length === 0) return res.status(401).json({ error: 'Invalid ortho' });
  const practiceId = ortho.rows[0].practice_id;

  const today = new Date().toISOString().slice(0, 10);
  const patients = await pool.query(
    'SELECT id, practice_id, name, status, created_at, start_date, dob, notes, contact FROM patients WHERE practice_id = $1 AND status = $2',
    [practiceId, 'active']
  );

  const out = [];
  for (const p of patients.rows) {
    const prompts = await pool.query(
      `SELECT dp.id, ps.id AS sub_id, ps.is_on_time, ps.reviewed_by
       FROM daily_prompts dp LEFT JOIN photo_submissions ps ON ps.daily_prompt_id = dp.id
       WHERE dp.patient_id = $1 AND dp.date = $2`,
      [p.id, today]
    );
    let todayReceived = 0, todayOnTime = 0, unreviewedCount = 0;
    prompts.rows.forEach((row) => {
      if (row.sub_id) {
        todayReceived++;
        if (row.is_on_time) todayOnTime++;
        if (row.reviewed_by == null) unreviewedCount++;
      } else unreviewedCount++;
    });

    const metrics7 = await getPatientMetricsInRange(pool, p.id, 7);
    out.push({
      ...p,
      todayReceived,
      todayExpected: 3,
      todayOnTime: todayOnTime,
      unreviewedCount,
      last7CompliancePct: metrics7.compliancePct,
    });
  }
  res.json(out);
});

// ---- GET /api/patients ----
app.get('/api/patients', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });
  const ortho = await pool.query('SELECT practice_id FROM orthodontists WHERE id = $1', [orthoId]);
  if (ortho.rows.length === 0) return res.status(401).json({ error: 'Invalid ortho' });
  const r = await pool.query(
    'SELECT id, practice_id, name, status, created_at, start_date, dob, notes, contact FROM patients WHERE practice_id = $1',
    [ortho.rows[0].practice_id]
  );
  res.json(r.rows);
});

// ---- GET /api/patients/:id ----
app.get('/api/patients/:id', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });

  const r = await pool.query(
    'SELECT id, practice_id, name, status, created_at, start_date, dob, notes, contact FROM patients WHERE id = $1',
    [req.params.id]
  );
  if (r.rows.length === 0) return res.status(404).json({ error: 'Patient not found' });
  const patient = r.rows[0];
  const last7 = await getPatientMetricsInRange(pool, patient.id, 7);
  const last30 = await getPatientMetricsInRange(pool, patient.id, 30);
  res.json({ ...patient, last7, last30 });
});

async function getPatientMetricsInRange(pool, patientId, days) {
  const start = new Date();
  start.setDate(start.getDate() - days);
  const startStr = start.toISOString().slice(0, 10);
  const endStr = new Date().toISOString().slice(0, 10);
  const r = await pool.query(
    `SELECT dp.id, ps.submitted_at, ps.is_on_time, ps.band_present
     FROM daily_prompts dp
     LEFT JOIN photo_submissions ps ON ps.daily_prompt_id = dp.id
     WHERE dp.patient_id = $1 AND dp.date >= $2 AND dp.date <= $3`,
    [patientId, startStr, endStr]
  );
  let expected = 0, received = 0, onTime = 0, bandPresent = 0;
  r.rows.forEach((row) => {
    expected++;
    if (row.submitted_at) {
      received++;
      if (row.is_on_time) onTime++;
      if (row.band_present === true) bandPresent++;
    }
  });
  const compliancePct = expected > 0 ? Math.round((bandPresent / expected) * 100) : 0;
  const onTimePct = received > 0 ? Math.round((onTime / received) * 100) : 0;
  return { expected, received, onTime, bandPresent, compliancePct, onTimePct, missingCount: expected - received };
}

// ---- GET /api/patients/:id/review?date= ----
app.get('/api/patients/:id/review', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });

  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const r = await pool.query(
    `SELECT dp.id, dp.patient_id, dp.date, dp.slot, dp.notification_sent_at, dp.submission_deadline_at,
        ps.id AS sub_id, ps.image_url, ps.submitted_at, ps.is_on_time, ps.reviewed_by, ps.band_present, ps.review_note
     FROM daily_prompts dp
     LEFT JOIN photo_submissions ps ON ps.daily_prompt_id = dp.id
     WHERE dp.patient_id = $1 AND dp.date = $2
     ORDER BY dp.slot`,
    [req.params.id, date]
  );

  const slots = [1, 2, 3].map((slot) => {
    const row = r.rows.find((x) => x.slot === slot);
    if (!row) return { slot, slotName: SLOT_NAMES[slot], prompt: null, submission: null };
    const prompt = {
      id: row.id,
      patient_id: row.patient_id,
      date: row.date,
      slot: row.slot,
      notification_sent_at: row.notification_sent_at,
      submission_deadline_at: row.submission_deadline_at,
    };
    const submission = row.sub_id
      ? {
          id: row.sub_id,
          daily_prompt_id: row.id,
          image_url: row.image_url,
          submitted_at: row.submitted_at,
          is_on_time: row.is_on_time,
          reviewed_by: row.reviewed_by,
          band_present: row.band_present,
          review_note: row.review_note,
        }
      : null;
    return { slot, slotName: SLOT_NAMES[slot], prompt, submission };
  });
  res.json({ date, slots });
});

// ---- POST /api/review (set band present for one prompt) ----
app.post('/api/review', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });

  const { dailyPromptId, bandPresent, note } = req.body || {};
  if (dailyPromptId == null || bandPresent == null) {
    return res.status(400).json({ error: 'dailyPromptId and bandPresent required' });
  }

  const exists = await pool.query('SELECT id FROM photo_submissions WHERE daily_prompt_id = $1', [dailyPromptId]);
  if (exists.rows.length > 0) {
    await pool.query(
      'UPDATE photo_submissions SET reviewed_by = $1, band_present = $2, review_note = $3 WHERE daily_prompt_id = $4',
      [orthoId, bandPresent, note || null, dailyPromptId]
    );
  } else {
    await pool.query(
      `INSERT INTO photo_submissions (id, daily_prompt_id, submitted_at, is_on_time, reviewed_by, band_present, review_note)
       VALUES ($1, $2, NULL, false, $3, $4, $5)`,
      ['sub-review-' + dailyPromptId, dailyPromptId, orthoId, bandPresent, note || null]
    );
  }
  res.json({ ok: true });
});

// ---- POST /api/review/mark-all ----
app.post('/api/review/mark-all', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });

  const { patientId, date } = req.body || {};
  if (!patientId || !date) return res.status(400).json({ error: 'patientId and date required' });

  const prompts = await pool.query(
    'SELECT id FROM daily_prompts WHERE patient_id = $1 AND date = $2',
    [patientId, date]
  );
  for (const row of prompts.rows) {
    const sub = await pool.query('SELECT id, band_present FROM photo_submissions WHERE daily_prompt_id = $1', [row.id]);
    const bandPresent = sub.rows.length && sub.rows[0].band_present != null ? sub.rows[0].band_present : true;
    if (sub.rows.length > 0) {
      await pool.query(
        'UPDATE photo_submissions SET reviewed_by = $1, band_present = $2 WHERE daily_prompt_id = $3',
        [orthoId, bandPresent, row.id]
      );
    } else {
      await pool.query(
        `INSERT INTO photo_submissions (id, daily_prompt_id, is_on_time, reviewed_by, band_present) VALUES ($1, $2, false, $3, $4)`,
        ['sub-review-' + row.id, row.id, orthoId, bandPresent]
      );
    }
  }
  res.json({ ok: true });
});

// ---- GET /api/reports/practice?days=7 ----
app.get('/api/reports/practice', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });

  const ortho = await pool.query('SELECT practice_id FROM orthodontists WHERE id = $1', [orthoId]);
  if (ortho.rows.length === 0) return res.status(401).json({ error: 'Invalid ortho' });
  const practiceId = ortho.rows[0].practice_id;
  const days = parseInt(req.query.days, 10) || 7;

  const patients = await pool.query(
    'SELECT id, practice_id, name, status, created_at, start_date, dob, notes, contact FROM patients WHERE practice_id = $1 AND status = $2',
    [practiceId, 'active']
  );
  const out = [];
  for (const p of patients.rows) {
    const m = await getPatientMetricsInRange(pool, p.id, days);
    out.push({ ...p, ...m });
  }
  out.sort((a, b) => b.compliancePct - a.compliancePct);
  res.json(out);
});

// ---- GET /api/reports/patient/:id?days=14 ----
app.get('/api/reports/patient/:id', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });

  const days = parseInt(req.query.days, 10) || 14;
  const patientId = req.params.id;
  const rows = [];
  const today = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const r = await pool.query(
      `SELECT dp.id, dp.slot, ps.submitted_at, ps.is_on_time, ps.band_present
       FROM daily_prompts dp LEFT JOIN photo_submissions ps ON ps.daily_prompt_id = dp.id
       WHERE dp.patient_id = $1 AND dp.date = $2 ORDER BY dp.slot`,
      [patientId, dateStr]
    );
    const slots = [1, 2, 3].map((slot) => {
      const row = r.rows.find((x) => x.slot === slot);
      if (!row) return { slot, slotName: SLOT_NAMES[slot], prompt: null, submission: null };
      const sub = row.submitted_at
        ? { is_on_time: row.is_on_time, band_present: row.band_present }
        : null;
      return { slot, slotName: SLOT_NAMES[slot], prompt: { id: row.id }, submission: sub };
    });
    rows.push({ date: dateStr, slots });
  }
  res.json(rows);
});

// ---- GET /api/schedule ----
app.get('/api/schedule', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });
  const ortho = await pool.query('SELECT practice_id FROM orthodontists WHERE id = $1', [orthoId]);
  if (ortho.rows.length === 0) return res.status(401).json({ error: 'Invalid ortho' });
  const practiceId = ortho.rows[0].practice_id;

  let weekStart = req.query.weekStart;
  if (!weekStart) {
    const d = new Date();
    const day = d.getDay();
    const toMonday = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + toMonday);
    weekStart = d.toISOString().slice(0, 10);
  }

  let slots = await pool.query(
    'SELECT date, slot, notification_time FROM schedule_slots WHERE practice_id = $1 AND date >= $2 AND date < $3 ORDER BY date, slot',
    [practiceId, weekStart, addDays(weekStart, 7)]
  );

  if (slots.rows.length === 0) {
    await randomizeScheduleForWeeks(practiceId, weekStart);
    slots = await pool.query(
      'SELECT date, slot, notification_time FROM schedule_slots WHERE practice_id = $1 AND date >= $2 AND date < $3 ORDER BY date, slot',
      [practiceId, weekStart, addDays(weekStart, 7)]
    );
  }

  const byDate = {};
  slots.rows.forEach((row) => {
    const d = row.date.toISOString ? row.date.toISOString().slice(0, 10) : String(row.date).slice(0, 10);
    if (!byDate[d]) byDate[d] = {};
    const t = row.notification_time;
    const timeStr = typeof t === 'string' ? t.slice(0, 5) : (t.hours + ':' + String(t.minutes).padStart(2, '0'));
    byDate[d][row.slot] = formatTimeForDisplay(timeStr);
  });

  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStart, i);
    days.push({
      date: d,
      dayName: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(d).getDay()],
      slots: {
        1: byDate[d]?.[1] || '—',
        2: byDate[d]?.[2] || '—',
        3: byDate[d]?.[3] || '—',
      },
    });
  }
  res.json({ weekStart, days });
});

function addDays(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatTimeForDisplay(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

function randomInRange(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const SCHEDULE_WEEKS_AHEAD = 12;

async function randomizeScheduleForWeek(practiceId, weekStart) {
  for (let i = 0; i < 7; i++) {
    const dateStr = addDays(weekStart, i);
    for (const slot of [1, 2, 3]) {
      let h, m;
      if (slot === 1) { h = randomInRange(8, 9); m = randomInRange(0, 59); }
      else if (slot === 2) { h = randomInRange(12, 14); m = randomInRange(0, 59); }
      else { h = randomInRange(19, 20); m = randomInRange(0, 59); }
      const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
      const id = `sched-${practiceId}-${dateStr}-${slot}`;
      await pool.query(
        `INSERT INTO schedule_slots (id, practice_id, date, slot, notification_time) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (practice_id, date, slot) DO UPDATE SET notification_time = $5`,
        [id, practiceId, dateStr, slot, timeStr]
      );
    }
  }
}

async function randomizeScheduleForWeeks(practiceId, weekStart, numWeeks = SCHEDULE_WEEKS_AHEAD) {
  for (let w = 0; w < numWeeks; w++) {
    const ws = addDays(weekStart, w * 7);
    await randomizeScheduleForWeek(practiceId, ws);
  }
}

// ---- POST /api/schedule/randomize ----
app.post('/api/schedule/randomize', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });
  const ortho = await pool.query('SELECT practice_id FROM orthodontists WHERE id = $1', [orthoId]);
  if (ortho.rows.length === 0) return res.status(401).json({ error: 'Invalid ortho' });
  const practiceId = ortho.rows[0].practice_id;

  let weekStart = req.body?.weekStart;
  if (!weekStart) {
    const d = new Date();
    const day = d.getDay();
    const toMonday = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + toMonday);
    weekStart = d.toISOString().slice(0, 10);
  }

  await randomizeScheduleForWeeks(practiceId, weekStart);
  res.json({ ok: true, weekStart });
});

// ---- PUT /api/schedule/slot ----
app.put('/api/schedule/slot', async (req, res) => {
  const orthoId = getOrthoId(req);
  if (!orthoId) return res.status(401).json({ error: 'X-Ortho-Id required' });
  const ortho = await pool.query('SELECT practice_id FROM orthodontists WHERE id = $1', [orthoId]);
  if (ortho.rows.length === 0) return res.status(401).json({ error: 'Invalid ortho' });
  const practiceId = ortho.rows[0].practice_id;

  const { date, slot, time } = req.body || {};
  if (!date || !slot || !time) return res.status(400).json({ error: 'date, slot, and time required' });
  const [h, m] = time.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return res.status(400).json({ error: 'Invalid time format (use HH:MM)' });
  const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
  const id = `sched-${practiceId}-${date}-${slot}`;
  await pool.query(
    `INSERT INTO schedule_slots (id, practice_id, date, slot, notification_time) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (practice_id, date, slot) DO UPDATE SET notification_time = $5`,
    [id, practiceId, date, slot, timeStr]
  );
  res.json({ ok: true });
});

// ---- GET /api/settings ----
app.get('/api/settings', (req, res) => {
  res.json({
    photoWindows: { morning: '8–10am', midday: '12–3pm', evening: '7–9pm' },
    onTimeThresholdMinutes: 5,
  });
});

// ---- Health check ----
app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`BANDZ API running on http://localhost:${PORT}`);
});
