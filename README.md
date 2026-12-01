# 🎅 Secret Santa HQ

A fun, festive, heavily animated **Secret Santa** web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **canvas-confetti**, **Resend**, and built-in **SQLite** (with an optional Supabase/PostgreSQL schema included).

## ✨ Key Features & Improvements

- **Zero-Config Local Startup:** Works out of the box with Node 24's built-in SQLite (`./data/secret-santa.db`), secure Email/Password auth, instant local Google Demo Sign-In (plus live Google OAuth 2.0 via env vars), and a **Spoiler-Safe North Pole Mailroom (`/mailroom`)** when `RESEND_API_KEY` is not configured.
- **Fair Derangement Shuffle + "Do Not Pair" Exclusions:** Cryptographically random shuffling guarantees nobody gets themselves, avoids boring 2-person swaps when possible, and supports mutual exclusion rules for couples/siblings.
- **Airtight Blind Organizer Mode:** Organizers track acknowledgement progress (`5/8 Elves Ready`) and wishlist readiness without `assigned_to_id` or `access_token` ever being queried or returned by the API until `event.status === 'REVEALED'`.
- **Magic Link Participant Portal (`/participant/[access_token]`):**
  - No login required, protected by a **Spoiler-Safe Identity Gate**.
  - **Interactive 3D Shaking Gift Box** that bursts open with confetti and synthesized Web Audio holiday chimes, plus a **Re-wrap** privacy toggle.
  - **One-click "Accept Mission 🎁"** updates the organizer dashboard live and triggers an organizer notification.
  - **Live Self-Service Wishlist Editor** with shopping links, priority tags, and an **Allergies / Sizes / Do-Not-Buy Notes** section.
  - **Anonymous Elf Notes (Santa ↔ Giftee Q&A):** Ask your giftee anonymous questions and reply to your Secret Santa without breaking cover!
- **The Grand Reveal:** Protected by a dramatic modal requiring the organizer to type **`REVEAL`**, followed by a 3-2-1 curtain-drop countdown, confetti cannons, fanfare chimes, the full `Giver ➔ Receiver` matrix, and a Gift-Giving Circle visualizer.
- **Settings Page (`/settings`):**
  - **3 Seasonal Themes:** Classic Christmas, Winter Wonderland, and Dark Elf Mode.
  - **Toggleable Snowfall Canvas, Synthesized Holiday Sound Effects, and Funny Mode** (switches micro-copy between cheeky holiday humor and polite phrasing).
  - **Account & Email Notification Settings** persisted to both `localStorage` and the database.

## 🚀 Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Optional Production Integrations (`.env.local`)

Copy `.env.example` to `.env.local` to enable live external providers:
- `RESEND_API_KEY` & `RESEND_FROM_EMAIL`: Dispatch live HTML emails via Resend.
- `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`: Enable real Google OAuth 2.0 login.
- `supabase/schema.sql`: Ready-to-run PostgreSQL + Row Level Security migration if deploying on Supabase.

## 🧪 Testing & Build

```bash
npm test
npm run build
```
