# BANDZ MVP

Orthodontic rubber band compliance: patients take 3 photos per day; orthodontists review and mark “rubber band present?”.

## Build plan

See **[STEP-BY-STEP.md](./STEP-BY-STEP.md)** for the phased build plan.

**Current step:** 1 — Orthodontist web app shell (layout, dark theme, sidebar, routing) ✅

## Run the orthodontist web app

```bash
npm install
npm run dev
```

Open the URL shown (e.g. http://localhost:5173). You get:

- Dark theme with green accents
- Left sidebar: Dashboard, Patients, Settings
- Top header: search, notifications, profile
- Placeholder content on each page

## Tech

- **Web:** React 18 + Vite + React Router
- **Mobile (later):** TBD (React Native/Expo or PWA)
- **Backend (later):** TBD for patients, photos, and review data
