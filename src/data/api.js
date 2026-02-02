/**
 * API helpers for BANDZ MVP.
 * When VITE_API_URL is set, uses the backend; otherwise uses mock data + localStorage.
 * All data-fetching functions return Promises so components can await or .then().
 */

import {
  patients,
  orthodontist,
  dailyPromptsList,
  photoSubmissions,
  SLOT_NAMES,
  ON_TIME_THRESHOLD_MINUTES,
} from './mockData.js';

const BASE = import.meta.env.VITE_API_URL;

async function fetchJson(path, options = {}) {
  const r = await fetch(BASE + path, { ...options, headers: { ...getAuthHeaders(), ...options.headers } });
  const text = await r.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch (_) {
    throw new Error(r.ok ? 'Invalid response from server' : `Server returned an error page (${r.status}). Is the API running?`);
  }
  if (!r.ok) throw new Error(data.error || `Server error (${r.status})`);
  return data;
}

function getAuthHeaders() {
  if (!BASE) return {};
  try {
    const o = JSON.parse(localStorage.getItem('bandz_ortho') || '{}');
    return o.id ? { 'X-Ortho-Id': o.id } : {};
  } catch (_) {
    return {};
  }
}

// Persist submissions in localStorage so review updates stick (no backend yet)
const STORAGE_KEY = 'bandz_submissions';
function loadSubmissions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return [...photoSubmissions];
}
function saveSubmissions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(submissions));
  } catch (_) {}
}
let submissions = loadSubmissions();
const promptById = Object.fromEntries(dailyPromptsList.map((p) => [p.id, p]));

function getPromptsForPatientAndDate(patientId, date) {
  return dailyPromptsList.filter((p) => p.patient_id === patientId && p.date === date);
}

function getSubmissionForPrompt(dailyPromptId) {
  return submissions.find((s) => s.daily_prompt_id === dailyPromptId);
}

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

// ---- Auth (mock impl) ----
function loginMock(email, password) {
  if (email === orthodontist.email && (password === 'demo' || password === 'bandz')) {
    return { ok: true, orthodontist };
  }
  return { ok: false };
}

export async function signup({ name, email, phone, password, isOrthodontist, practiceCode }) {
  if (!BASE) return { ok: false, error: 'Sign up requires the API server. Set VITE_API_URL in .env' };
  let data = {};
  try {
    const r = await fetch(BASE + '/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name?.trim(),
        email: email?.trim(),
        phone: phone?.trim() || '',
        password,
        isOrthodontist: !!isOrthodontist,
        practiceCode: (practiceCode || '').trim().toUpperCase(),
      }),
    });
    const text = await r.text();
    try {
      data = text ? JSON.parse(text) : {};
    } catch (_) {
      data = { error: text || 'Invalid response from server' };
    }
    if (!r.ok) return { ok: false, error: data.error || `Server error (${r.status})` };
    return { ok: true, orthodontist: data.orthodontist };
  } catch (err) {
    return { ok: false, error: err.message || 'Network error — is the API running at ' + BASE + '?' };
  }
}

export async function login(email, password) {
  if (BASE) {
    const r = await fetch(BASE + '/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!r.ok) return { ok: false };
    const data = await r.json();
    return { ok: true, orthodontist: data.orthodontist };
  }
  return loginMock(email, password);
}

// ---- Patient API (for mobile app) ----
export async function patientSignup({ practiceCode, name, email, password, phone, dob }) {
  if (!BASE) return { ok: false, error: 'Patient signup requires the API server' };
  const r = await fetch(BASE + '/patients/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ practiceCode, name, email, password, phone, dob }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, error: data.error || 'Sign up failed' };
  return { ok: true, patient: data.patient };
}

export async function patientLogin(email, password) {
  if (!BASE) return { ok: false, error: 'Patient login requires the API server' };
  const r = await fetch(BASE + '/patients/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, error: data.error || 'Login failed' };
  return { ok: true, patient: data.patient };
}

export async function submitPatientPhoto(patientId, date, slot, imageUrl) {
  if (!BASE) return Promise.reject(new Error('Photo submission requires the API server'));
  return fetchJson('/patients/photo', {
    method: 'POST',
    headers: { 'X-Patient-Id': patientId, 'Content-Type': 'application/json' },
    body: JSON.stringify({ date, slot, imageUrl }),
  });
}

export function getCurrentOrthodontist() {
  return orthodontist;
}

// ---- Dashboard stats (mock impl) ----
function getDashboardStatsMock() {
  const today = getToday();
  const activePatients = patients.filter((p) => p.status === 'active');
  const totalExpected = activePatients.length * 3; // 3 slots per day

  let totalReceived = 0;
  let totalOnTime = 0;
  let totalReviewed = 0;
  let bandPresentCount = 0;
  let unreviewedCount = 0;
  const flaggedPatientIds = new Set();

  activePatients.forEach((patient) => {
    const prompts = getPromptsForPatientAndDate(patient.id, today);
    let received = 0;
    let onTime = 0;
    let unreviewed = 0;
    prompts.forEach((prompt) => {
      const sub = getSubmissionForPrompt(prompt.id);
      if (sub) {
        totalReceived += 1;
        received += 1;
        if (sub.is_on_time) totalOnTime += 1;
        if (sub.is_on_time) onTime += 1;
        if (sub.reviewed_by != null) {
          totalReviewed += 1;
          if (sub.band_present) bandPresentCount += 1;
        } else unreviewed += 1;
      } else unreviewed += 1;
    });
    unreviewedCount += unreviewed;
    if (received < 3 || onTime < 2) flaggedPatientIds.add(patient.id);
  });

  // Compliance % = band confirmed ÷ total photos reviewed (not total expected)
  const compliancePct = totalReviewed > 0 ? Math.round((bandPresentCount / totalReviewed) * 100) : 0;
  const onTimePct = totalReceived > 0 ? Math.round((totalOnTime / totalReceived) * 100) : 0;

  return {
    patientsMonitored: activePatients.length,
    compliancePct,
    onTimePct,
    unreviewedCount,
    patientsFlagged: flaggedPatientIds.size,
  };
}

export function getDashboardStats() {
  if (BASE) {
    return fetchJson('/dashboard/stats');
  }
  return Promise.resolve(getDashboardStatsMock());
}

// ---- Dashboard patient list (mock impl) ----
function getDashboardPatientListMock() {
  const today = getToday();
  const activePatients = patients.filter((p) => p.status === 'active');

  return activePatients.map((patient) => {
    const prompts = getPromptsForPatientAndDate(patient.id, today);
    let received = 0;
    let onTime = 0;
    let unreviewed = 0;
    prompts.forEach((prompt) => {
      const sub = getSubmissionForPrompt(prompt.id);
      if (sub) {
        received += 1;
        if (sub.is_on_time) onTime += 1;
        if (sub.reviewed_by == null) unreviewed += 1;
      } else unreviewed += 1;
    });

    const { compliancePct: last7Compliance } = getPatientMetricsInRangeMock(patient.id, 7);
    return {
      ...patient,
      todayReceived: received,
      todayExpected: 3,
      todayOnTime: onTime,
      unreviewedCount: unreviewed,
      last7CompliancePct: last7Compliance,
    };
  });
}

export function getDashboardPatientList() {
  if (BASE) {
    return fetchJson('/dashboard/patients');
  }
  return Promise.resolve(getDashboardPatientListMock());
}

// ---- Patient metrics in range (7 or 30 days) (mock impl) ----
function getPatientMetricsInRangeMock(patientId, days) {
  const today = new Date();
  let expected = 0;
  let received = 0;
  let onTime = 0;
  let bandPresent = 0;
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const prompts = getPromptsForPatientAndDate(patientId, dateStr);
    prompts.forEach((prompt) => {
      expected += 1;
      const sub = getSubmissionForPrompt(prompt.id);
      if (sub) {
        received += 1;
        if (sub.is_on_time) onTime += 1;
        if (sub.band_present === true) bandPresent += 1;
      }
    });
  }
  const compliancePct = expected > 0 ? Math.round((bandPresent / expected) * 100) : 0;
  const onTimePct = received > 0 ? Math.round((onTime / received) * 100) : 0;
  const missingCount = expected - received;
  return { expected, received, onTime, bandPresent, compliancePct, onTimePct, missingCount };
}

// ---- Patient by id (mock impl) ----
function getPatientByIdMock(id) {
  const patient = patients.find((p) => p.id === id);
  if (!patient) return null;
  const last7 = getPatientMetricsInRangeMock(patient.id, 7);
  const last30 = getPatientMetricsInRangeMock(patient.id, 30);
  return { ...patient, last7, last30 };
}

export function getPatientById(id) {
  if (BASE) {
    return fetchJson('/patients/' + encodeURIComponent(id)).catch(() => null);
  }
  return Promise.resolve(getPatientByIdMock(id));
}

// ---- Review screen: prompts for patient + date (mock impl) ----
function getReviewDataMock(patientId, date) {
  const prompts = getPromptsForPatientAndDate(patientId, date);
  const slots = [1, 2, 3].map((slot) => {
    const prompt = prompts.find((p) => p.slot === slot);
    if (!prompt) return { slot, slotName: SLOT_NAMES[slot], prompt: null, submission: null };
    const submission = getSubmissionForPrompt(prompt.id);
    return { slot, slotName: SLOT_NAMES[slot], prompt, submission };
  });
  return { date, slots };
}

export function getReviewData(patientId, date) {
  if (BASE) {
    return fetchJson('/patients/' + encodeURIComponent(patientId) + '/review?date=' + encodeURIComponent(date));
  }
  return Promise.resolve(getReviewDataMock(patientId, date));
}

// ---- Submit review (mock impl) ----
function setBandPresentMock(dailyPromptId, bandPresent, note = null) {
  const sub = submissions.find((s) => s.daily_prompt_id === dailyPromptId);
  if (sub) {
    sub.reviewed_by = orthodontist.id;
    sub.band_present = bandPresent;
    sub.review_note = note;
    saveSubmissions();
  } else {
    submissions.push({
      id: `sub-review-${dailyPromptId}`,
      daily_prompt_id: dailyPromptId,
      image_url: null,
      submitted_at: null,
      is_on_time: false,
      reviewed_by: orthodontist.id,
      band_present: bandPresent,
      review_note: note,
    });
    saveSubmissions();
  }
}

function markAllReviewedForPatientAndDateMock(patientId, date) {
  const prompts = getPromptsForPatientAndDate(patientId, date);
  prompts.forEach((prompt) => {
    const sub = getSubmissionForPrompt(prompt.id);
    const bandPresent = sub ? (sub.band_present ?? true) : false;
    const existing = submissions.find((s) => s.daily_prompt_id === prompt.id);
    if (existing) {
      existing.reviewed_by = orthodontist.id;
      existing.band_present = bandPresent;
    } else {
      submissions.push({
        id: `sub-review-${prompt.id}`,
        daily_prompt_id: prompt.id,
        image_url: null,
        submitted_at: null,
        is_on_time: false,
        reviewed_by: orthodontist.id,
        band_present: bandPresent,
        review_note: null,
      });
    }
  });
  saveSubmissions();
}

export function setBandPresent(dailyPromptId, bandPresent, note = null) {
  if (BASE) {
    return fetchJson('/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dailyPromptId, bandPresent, note }),
    });
  }
  setBandPresentMock(dailyPromptId, bandPresent, note);
  return Promise.resolve();
}

export function markAllReviewedForPatientAndDate(patientId, date) {
  if (BASE) {
    return fetchJson('/review/mark-all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientId, date }),
    });
  }
  markAllReviewedForPatientAndDateMock(patientId, date);
  return Promise.resolve();
}

// ---- Reports: practice-level table (mock impl) ----
function getPracticeReportMock(days = 7) {
  const activePatients = patients.filter((p) => p.status === 'active');
  const rows = activePatients.map((p) => {
    const m = getPatientMetricsInRangeMock(p.id, days);
    return { ...p, ...m };
  });
  rows.sort((a, b) => b.compliancePct - a.compliancePct);
  return rows;
}

export function getPracticeReport(days = 7) {
  if (BASE) {
    return fetchJson('/reports/practice?days=' + days);
  }
  return Promise.resolve(getPracticeReportMock(days));
}

// ---- Reports: patient daily breakdown (mock impl) ----
function getPatientDailyBreakdownMock(patientId, days = 30) {
  const today = new Date();
  const rows = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const { slots } = getReviewDataMock(patientId, dateStr);
    rows.push({ date: dateStr, slots });
  }
  return rows;
}

export function getPatientDailyBreakdown(patientId, days = 30) {
  if (BASE) {
    return fetchJson('/reports/patient/' + encodeURIComponent(patientId) + '?days=' + days);
  }
  return Promise.resolve(getPatientDailyBreakdownMock(patientId, days));
}

// ---- Patients list (for nav / reports) ----
export function getPatients() {
  if (BASE) {
    return fetchJson('/patients');
  }
  return Promise.resolve(patients);
}

// ---- Schedule ----
function buildEmptyScheduleDays(weekStart) {
  const start = weekStart || (() => {
    const d = new Date();
    const day = d.getDay();
    const toMonday = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + toMonday);
    return d.toISOString().slice(0, 10);
  })();
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().slice(0, 10);
    days.push({ date: dateStr, dayName: d.toLocaleDateString('en-US', { weekday: 'long' }), slots: { 1: '—', 2: '—', 3: '—' } });
  }
  return { weekStart: start, days };
}

export function getSchedule(weekStart) {
  if (BASE) {
    const q = weekStart ? '?weekStart=' + encodeURIComponent(weekStart) : '';
    return fetchJson('/schedule' + q);
  }
  return Promise.resolve(buildEmptyScheduleDays(weekStart));
}

export function randomizeSchedule(weekStart) {
  if (BASE) {
    return fetchJson('/schedule/randomize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(weekStart ? { weekStart } : {}),
    });
  }
  return Promise.resolve({ ok: true });
}

export function updateScheduleSlot(date, slot, time) {
  if (BASE) {
    return fetchJson('/schedule/slot', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, slot, time }),
    });
  }
  return Promise.resolve({ ok: true });
}

export { SLOT_NAMES, ON_TIME_THRESHOLD_MINUTES };
