# BANDZ MVP — Step-by-step build plan

Use this as the order of work. Each step is scoped so it can be built and tested before moving on.

---

## Phase 1: Orthodontist website (web app)

| Step | What to build | Outcome |
|------|----------------|---------|
| **1** | **App shell** — Layout, dark theme, green accents, left sidebar (Dashboard, Patients, Settings), top header (search, profile), React Router | Navigate between placeholder pages; design matches mockups |
| **2** | **Data + API** — Simple backend (e.g. Node/Express or Vite proxy + JSON). Data: practices, doctors, patients, daily slots, photos, “rubber band present” review | Can read/write patients and photos; no UI yet |
| **3** | **Dashboard page** — Patient list with: name, photos today (0/3, 1/3, 2/3, 3/3), unreviewed count, Compliance %, On-time %. Use mock or API data | Orthodontist sees overview per patient |
| **4** | **Patient detail page** — Daily photo submissions by date; each photo: time submitted, on-time badge, “Rubber band present?” Yes/No toggle; orthodontist marks and saves | Full manual review flow |
| **5** | **Auth (minimal)** — Simple login for orthodontist (e.g. one practice/doctor for MVP); protect dashboard and patient routes | Only logged-in user can see data |

---

## Phase 2: Patient mobile app

| Step | What to build | Outcome |
|------|----------------|---------|
| **6** | **Mobile app shell** — React Native/Expo or PWA. BANDZ branding, home screen layout: profile, “Today’s Snaps” (3 slots), stats (On-time %, Total snaps) | Shell only; no real data or notifications |
| **7** | **Notification + timer** — 3 daily slots (windows: 8–10am, 12–3pm, 7–9pm), random time per window. When notification fires: open app, start 5‑minute timer | Patient gets 3 prompts and sees countdown |
| **8** | **Photo capture + upload** — Camera screen with 5‑min timer; capture photo, upload to same API; slot marked on-time or late by server | Photos appear in orthodontist dashboard |
| **9** | **Home screen data** — Today’s 3 slots with thumbnail or placeholder, status (On-time / Late / Missing), and basic stats from API | Patient sees their own compliance |

---

## Phase 3: End-to-end and polish

| Step | What to build | Outcome |
|------|----------------|---------|
| **10** | **Metrics** — On-time % and Compliance % computed correctly (backend + displayed on dashboard and patient app) | Numbers match MVP definitions |
| **11** | **Manual QA** — Run through: 3 notifications → 3 photos → orthodontist reviews → percentages update | MVP success criteria met |

---

## What we are NOT building (MVP)

- AI image recognition  
- Messaging or chat  
- Reminders beyond the 3 daily notifications  
- Editable time windows  
- Patient messaging or feedback  
- Complex charts or graphs  

---

**Next:** Start with **Step 1** — orthodontist web app shell (layout, theme, sidebar, routing).
