# Life Edit

> **Your life. Your rules. Your next chapter.**  
> Turn life goals into manageable daily actions — *progress over perfection.*

An ADHD-friendly personal operating system built with React, Vite, TypeScript, Tailwind CSS, Express, MongoDB Atlas, Web Push, and a swappable AI provider layer (`shared/`, `client/`, `server/` npm workspaces).

## Implemented Phases (Phases 1–8)

- **Clean Flat Colourful Design System:** Warm cream Light Mode (`#FAF7F2`) & deep ink Dark Mode (`#14121B`) with solid pastel accents and **zero gradients**.
- **ADHD-Friendly UX:** Max 3 daily priorities, obvious `nextAction`, `⌘K` Quick Capture, and 6 real modes (`Standard`, `Low Energy`, `Overwhelm` with 4-4-4 box breathing, `Restart`, `Focus`, `Planning` with buffer warning).
- **2027 Personal Goals:** Pre-populated across all 8 life areas (relationship goals stay qualitative; PG meals are served so zero cooking or meal-planning tasks are generated).
- **Core Productivity (Full CRUD):** Goals + milestone sliders, Tasks (List & Kanban, search, subtasks, defer), Habits (flexible weekly targets, pause/resume), Calendar (`Day`, `Week`, `Month`, `Agenda`) with **provisional Coaching Class** (`2027-01-11`, `10:30 AM` `Asia/Kolkata`, `30–60 min` commute window, no auto-recurrence).
- **Focus Room:** Custom Pomodoro durations, session goal, Zen fullscreen overlay, built-in Web Audio soundscapes (`Rain`, `Brown`, `Calm`), Distraction Parking Lot.
- **AI Companion & Planner:** Swappable backend (`anthropic`, `openai`, `gemini`) with honest `guided-fallback` when no API key is set, plus strict **Preview → Edit → Confirm** gate.
- **Real OS Web Push Notifications:** Service Worker (`sw.js`) + `PushManager.subscribe` + `web-push` backend sender + quiet hours + scheduled push jobs + iOS/iPadOS Home Screen guide.
- **Journal, Reviews, Insights & Non-Punitive Gamification:** Daily/Weekly/Monthly reflections, flat colourful category & goal charts, positive-only XP, rank titles, 10 badges, custom rewards, CSS confetti burst.
- **Performance:** Route-level `React.lazy()` code-splitting.

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (never commit real secrets)
cp .env.example server/.env

# 3. Build & test all workspaces
npm run build
npm test

# 4. Run frontend & backend
npm run dev
```

## Enabling Real OS Web Push Notifications

1. Generate VAPID keys (keep the private key secret in `server/.env`):
   ```bash
   npm run build -w server
   npm run generate:vapid -w server
   ```
2. Paste `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` into `server/.env` and restart the server.
3. Open **Settings → Real OS Notifications (Web Push)**, tap **Enable Real Notifications**, and tap **Send Test OS Notification**.
4. **iPhone / iPad (iOS 16.4+):** Tap **Share → Add to Home Screen** first, open Life Edit from the Home Screen icon, then enable notifications.

## Enabling MongoDB Atlas, AI, & Google Calendar

Add these to `server/.env`:
- **MongoDB Atlas:** `MONGODB_URI`, `JWT_ACCESS_SECRET`
- **AI Provider (free tier default):** `AI_PROVIDER=gemini`, `AI_MODEL=gemini-2.0-flash`, and `GEMINI_API_KEY` from Google AI Studio (also supports `openai` or `anthropic` optionally)
- **Google Calendar OAuth 2.0:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, and a 64-hex-char `TOKEN_ENCRYPTION_KEY` (AES-256-GCM at rest).
  - *Apple Calendar note:* Add your synced Google account inside Apple Calendar on iPhone/iPad/Mac. This is Google Calendar sync shown in Apple Calendar — not direct iCloud Calendar integration.

## Deployment Overview

- **Frontend (`client/`):** Deploy to Vercel with root `client`, build command `npm run build -w shared && npm run build -w client`, output `dist`, and `VITE_API_BASE_URL` pointing to your backend.
- **Backend (`server/`):** Deploy to Render, Railway, or Fly.io with build `npm run build -w shared && npm run build -w server`, start `node server/dist/index.js`, and all secrets from `.env.example`.
- **Database:** MongoDB Atlas M0/M10 cluster with strict IP/user credentials.
