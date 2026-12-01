# 🎅 Secret Santa Web Application — Implementation Plan

## 1. Project Overview & Vibe
Build a fun, festive, and heavily animated **Secret Santa** web application. The app should feel playful and humorous (witty holiday copy, funny loading states, interactive animations) while strictly maintaining the secrecy of the pairings—**even from the organizer**—until the final "Grand Reveal."

### Key Goals
- **Seamless Onboarding:** Organizers log in via Google or Email.
- **Easy Setup:** Add multiple participants (Name, Email, optional initial Wishlist).
- **Fair & Secret Shuffling:** Mathematically guaranteed derangement (nobody gets themselves) with automated email dispatch.
- **Magic Link Participation:** Participants click a link in their email to view their match, acknowledge participation (notifying the organizer), and update their own wishlist.
- **Blind Organizer Mode:** The organizer can track who has acknowledged their email, but **cannot** see who is assigned to whom until the event ends.
- **The Grand Reveal:** Protected by a strict confirmation modal requiring the organizer to type `REVEAL`.
- **Customizable Experience:** A dedicated Settings page for UI themes, animations, sound effects, and event rules.

---

## 2. Recommended Tech Stack
- **Framework:** Next.js (App Router) with TypeScript
- **Styling:** Tailwind CSS
- **Animations:** Framer Motion + `canvas-confetti` (for reveals & celebrations) + Lucide Icons
- **Backend & Auth:** Supabase (PostgreSQL + Google/Email Auth + Row Level Security) *or* Firebase
- **Email Service:** Resend (with React Email templates for festive, funny HTML emails)

---

## 3. Core User Flows & Functional Requirements

### A. Authentication (Organizer)
- Login / Sign-up page supporting **Google OAuth** and **Email/Password** (or Magic Link).
- Redirect authenticated organizers to their **Event Dashboard**.

### B. Event Creation & Participant Management
- Organizer creates a Secret Santa Event (Event Name, Budget Limit, Exchange Date, Custom Note).
- Organizer adds multiple participants via a dynamic form (or bulk add):
  - `Name` (Required)
  - `Email` (Required, must be unique per event)
  - `Initial Wishlist` (Optional)
- Minimum of **3 participants** required to shuffle.

### C. Shuffle Algorithm & Email Dispatch
- **Shuffle Logic:** Implement a derangement algorithm (e.g., Sattolo's algorithm or Fisher-Yates with self-assignment check) so no participant is assigned to themselves.
- **Unique Tokens:** Generate a cryptographically secure `access_token` for each participant.
- **Email Dispatch:** Trigger emails to all participants containing:
  - Festive, funny copy.
  - A CTA button linking to `/participant/[access_token]`.
  - *(Optional)* The name of their assigned recipient directly in the email, or hidden behind the link for extra suspense.

### D. Participant Portal (`/participant/[access_token]`)
- **No login required** (authenticated via secure unique token).
- **Acknowledgement:**
  - When the participant clicks the link from their email and views/clicks "Accept Mission 🎁", record `acknowledged_at` in the database.
  - Automatically update the Organizer's dashboard status to **"Acknowledged ✅"** and optionally send an email/in-app notification to the organizer.
- **Reveal Card:** Interactive animated gift box they click to unwrap and see who they are Secret Santa for, along with that person's wishlist.
- **My Wishlist:** A form where the participant can add, edit, or update their own wishlist items (with links or notes). Whenever they update it, their Secret Santa can see the updated list on their portal.

### E. Blind Organizer Dashboard
- Displays event overview:
  - Total participants vs. Acknowledged count (e.g., "5/8 Elves Ready").
  - Participant list showing: `Name`, `Email`, `Acknowledgement Status` (Pending / Acknowledged), and `Wishlist Status` (Empty / Updated).
- **Strict Secrecy Rule:**
  - Do **NOT** query or expose `assigned_to_id` to the organizer's frontend while `event.status !== 'REVEALED'`.
  - Enforce this at the API/Database level so inspecting network requests won't spoil the surprise!

### F. The Grand Reveal
- Available once the event is in `SHUFFLED` status.
- Organizer clicks **"Reveal All Assignments 🎄"**.
- **Confirmation Modal:**
  - Displays a dramatic warning (e.g., *"Are you sure? Once the sleigh lands, the secret is out forever!"*).
  - Requires the organizer to type **`REVEAL`** (case-insensitive or exact match) into an input box to enable the confirm button.
- Upon confirmation:
  - Update `event.status = 'REVEALED'`.
  - Trigger confetti explosion & celebratory animation.
  - Display the full pairing matrix (Giver ➔ Receiver).

---

## 4. Database Schema (Relational / PostgreSQL)

### `events`
- `id` (UUID, PK)
- `organizer_id` (UUID, FK -> auth.users)
- `title` (Text)
- `budget` (Text, nullable)
- `exchange_date` (Timestamp, nullable)
- `status` (Enum: `'DRAFT'`, `'SHUFFLED'`, `'REVEALED'`)
- `created_at` (Timestamp)

### `participants`
- `id` (UUID, PK)
- `event_id` (UUID, FK -> events.id)
- `name` (Text)
- `email` (Text)
- `wishlist` (Text / JSONB)
- `assigned_to_id` (UUID, FK -> participants.id, nullable)
- `access_token` (Text, Unique, Indexed)
- `acknowledged` (Boolean, default `false`)
- `acknowledged_at` (Timestamp, nullable)

### `user_settings`
- `user_id` (UUID, PK, FK -> auth.users)
- `theme` (Enum: `'CLASSIC_CHRISTMAS'`, `'WINTER_WONDERLAND'`, `'DARK_ELF'`)
- `snow_enabled` (Boolean, default `true`)
- `sound_effects` (Boolean, default `true`)
- `funny_mode` (Boolean, default `true`)
- `notify_on_acknowledge` (Boolean, default `true`)

---

## 5. UI/UX, Animations & "Funny" Factor
Make the site memorable and delightful:
- **Animated Background:** Toggleable falling snow particles and subtle twinkling fairy lights at the top of the screen.
- **Funny Micro-Copy:**
  - Loading states: *"Bribing the reindeer..."*, *"Checking the Naughty List..."*, *"Hiding receipts..."*
  - Empty wishlist: *"Mystery Box enthusiast (No wishlist added yet)"*
  - Shuffle button: *"Unleash the Chaos (Shuffle & Send)"*
- **Interactive Animations (Framer Motion):**
  - **Gift Unwrap:** Participants tap a shaking 3D-style gift box that bursts open with confetti to reveal their match.
  - **Shuffle Animation:** Slot-machine or swirling card animation when the organizer triggers the shuffle.
  - **Grand Reveal:** Dramatic countdown or curtain-drop animation before showing all pairs.

---

## 6. Settings Page (`/settings`)
A dedicated settings page accessible from the navbar with two tabs:
1. **UI & Fun Settings:**
   - **Theme Selector:** Classic Red/Green, Snowy Blue/White, or Cozy Dark Mode.
   - **Snowfall Toggle:** Turn background snow animation On/Off (for performance/accessibility).
   - **Sound Effects Toggle:** Festive jingles/pops on button clicks and reveals.
   - **Funny Mode Toggle:** Switch between hilarious/snarky holiday copy and standard polite copy.
2. **Account & Notification Settings:**
   - Toggle email alerts when a participant acknowledges their Secret Santa email.
   - Profile details & Sign Out button.

---

## 7. Step-by-Step Implementation Phases

### Phase 1: Project Setup & Auth
- Initialize Next.js + Tailwind CSS + Framer Motion.
- Configure Supabase/Firebase Auth (Google + Email).
- Build the festive Navbar, Layout, and Snowfall background component.

### Phase 2: Organizer Dashboard & Participant CRUD
- Create Event creation flow.
- Build the Participant list manager (Add/Edit/Delete participants with Name, Email, Wishlist).

### Phase 3: Shuffle Engine & Email Integration
- Implement the derangement shuffle API route.
- Integrate Resend to send festive HTML emails with unique `/participant/[access_token]` links.
- Lock participant additions once shuffled (or handle re-shuffling safely).

### Phase 4: Participant Portal & Wishlist
- Build `/participant/[access_token]` page.
- Implement the interactive Gift Unwrap animation.
- Wire up the "Acknowledge" action to update the DB and notify the organizer.
- Build the self-service Wishlist editor.

### Phase 5: Blind Mode Security & Grand Reveal
- Audit API responses to guarantee `assigned_to_id` is never leaked to the organizer before reveal.
- Build the `REVEAL` confirmation modal with text-input validation and confetti celebration.

### Phase 6: Settings Page & Polish
- Build the `/settings` page and persist UI preferences (theme, snow, sound, funny mode) in local storage + database.
- Final responsiveness check (mobile-friendly for participants opening emails on their phones).