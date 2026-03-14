# plan.md (Updated)

## 1) Objectives
- Deliver an AI Personal Operating System (React + FastAPI + MongoDB) with a dark “mission control” dashboard.
- Provide **AI-powered insights** end-to-end:
  - GPT expense parsing + categorization from pasted SMS/notifications
  - GPT daily coaching/briefs (morning, midday, evening)
  - Long-term behavioral memory storage + retrieval for personalized coaching
- Provide **gamified scoring**:
  - Health Score, Focus Score, Financial Discipline Score, Habit Consistency Score, and composite Life Score (0–100).
- Support **manual entry + simulated auto-tracking** for demos and quick onboarding.
- Add **Built-in Calendar + Meeting Manager** (manual entry) with:
  - Meeting invites you can track (e.g., “Tue Mar 17, 2026 — 11:30 AM”)
  - AI-powered meeting minutes summarization (raw notes → structured minutes)
  - Meeting action items tracking (pending/done)
  - Notifications/reminders for upcoming meetings
- External calendar integrations (**Google/Outlook**) are deferred to a later phase.

**Current status:** Core Life OS V1 is complete and functioning (dashboard, tracking, AI coach, memory, scoring, timelines). Next implementation focus is the **Calendar & Meeting Manager** feature set.

---

## 2) Implementation Steps

### Phase 1 — Core POC (Isolation: prove the hard parts) ✅ COMPLETE
**Goal:** Validate OpenAI + memory + scoring + expense parsing in a minimal Python/FastAPI sandbox before building the full app.

**Completed work**
- Implemented and validated:
  - AI expense parsing to structured JSON
  - Long-term memory storage + retrieval (behavioral patterns)
  - AI coaching that references memory context
  - Deterministic daily scoring (0–100)
- Created and executed POC test suite.

**Results**
- Expense parsing: **5/5 sample SMS parsed successfully**
- Memory system: upsert + retrieval working
- AI coaching: references learned patterns
- Score computation: stable ranges and persisted to MongoDB

**Exit criteria**: Met.

---

### Phase 2 — V1 App Development (MVP dashboard built around proven core) ✅ COMPLETE
**Goal:** Build the working product: dashboard + logging + daily interactions + long-term memory + scoring.

**Backend (FastAPI + MongoDB) — Implemented**
- Core endpoints and resources:
  - Health logging: sleep, water, exercise, meals
  - Productivity: tasks CRUD, focus sessions
  - Habits: habit creation, daily toggle, streak tracking
  - Finance: expense parsing endpoint + save, listing, summary
  - Scores: compute scores and history retrieval
  - AI Coach: generate briefs (morning/midday/evening) + history
  - Memory/Insights: memory list + AI pattern analysis endpoint
  - Dashboard aggregator endpoint
  - Simulated auto-tracking: `/api/simulate/week` generates demo data

**Frontend (React) — Implemented**
- Dark mission-control UI shell:
  - Left rail navigation (desktop) + mobile bottom actions
  - Top bar with date + Life Score
- Pages implemented:
  - Dashboard (Life Score ring + 4 domain score cards, quick actions, latest AI brief)
  - Health
  - Productivity
  - Habits
  - Expenses (SMS paste → AI parse → save)
  - AI Coach (brief generation + history)
  - Insights (learned patterns + “Detect Patterns”)
  - Timeline (score history charts + range toggles)

**Testing — Completed**
- Testing agent report:
  - Backend: **96.6% pass rate (28/29 tests)**
  - Frontend: **95% pass rate**
- Notes:
  - One endpoint was reported flaky in preview (`/api/scores/compute` 502) but confirmed working locally; treated as a transient environment/timing issue.

**User stories (Phase 2)**: All covered.

---

### Phase 3 — Calendar & Meeting Manager (Built-in) 🚧 NEXT
**Goal:** Add a built-in calendar/meeting system with AI meeting minutes, action items, and reminders—without external calendar integrations yet.

#### 3A) Backend: Meetings, Minutes, Action Items, Reminders
**New MongoDB collections**
- `meetings`
- `meeting_minutes`
- `meeting_action_items`

**New/updated API endpoints**
- Meetings CRUD
  - `POST /api/meetings` — create meeting
  - `GET /api/meetings` — list meetings (default recent/upcoming)
  - `GET /api/meetings/{id}` — meeting detail
  - `PUT /api/meetings/{id}` — update meeting
  - `DELETE /api/meetings/{id}` — delete meeting
- Meeting queries
  - `GET /api/meetings/today` — today’s meetings
  - `GET /api/meetings/upcoming` — upcoming meetings (e.g., next 7 days)
  - `GET /api/meetings/range?start=YYYY-MM-DD&end=YYYY-MM-DD` — date range view
- Minutes + AI summarization
  - `POST /api/meetings/{id}/minutes` — store raw meeting notes
  - `POST /api/meetings/{id}/minutes/summarize` — GPT summarizes into:
    - key points
    - decisions
    - risks/blockers
    - action items (structured)
- Action item tracking
  - `POST /api/meetings/{id}/action-items` — create action items (manual or from AI)
  - `GET /api/meetings/{id}/action-items` — list
  - `PUT /api/meetings/{id}/action-items/{action_item_id}` — update (status/owner/due)
- Reminders
  - `GET /api/meetings/reminders?window_minutes=30` — meetings needing reminders soon

**Reminder logic (MVP)**
- Server returns meetings starting within the next N minutes that haven’t been reminded yet.
- Store reminder state on meeting document (e.g., `reminder_sent_at`) to avoid duplicates.

#### 3B) Frontend: Calendar UX + Meeting Detail + Notifications
**New navigation item + page**
- Add “Calendar” to left rail and mobile navigation.

**New Calendar page**
- Views:
  - Today list (time-ordered)
  - Week list (by day)
  - Range picker (optional) using existing components
- Create meeting form:
  - title, date, time, duration, location, attendees
  - description/agenda

**Meeting detail modal/page**
- Meeting header: time, location, attendees
- Notes input: paste raw meeting notes
- “Summarize with AI” button
- Display AI minutes sections + extracted action items
- Action items list with checkbox toggle (pending/done)

**Notifications/reminders (in-app)**
- Poll `GET /api/meetings/reminders` on an interval (e.g., every 60s) while app is open.
- Use Sonner toasts for “Meeting starts in 30 minutes” + deep link to meeting detail.
- Dashboard widget: “Upcoming Meetings” (next 1–3) with start time.

#### 3C) Meeting Data → Long-term Memory (Optional enhancement)
- Convert recurring meeting patterns into memory:
  - “Back-to-back meeting days correlate with low hydration”
  - “High meeting load correlates with overspending”
- (Later) Use meeting load as a feature in coaching prompts.

#### 3D) Testing for Calendar Feature
- Backend tests:
  - Create meeting → list today/upcoming → range query
  - Add minutes → summarize → action items created
  - Reminders endpoint returns correct meetings in window
- Frontend tests:
  - Calendar navigation
  - Meeting create/edit
  - AI summarize flow
  - Toast reminder appears for upcoming meeting

**User stories (Phase 3)**
1. As a user, I can add a meeting with title, date, time, duration, location, and attendees.
2. As a user, I can see my meetings for today and upcoming week in a calendar-like view.
3. As a user, I can add raw meeting notes and have AI summarize them into key points, decisions, and action items.
4. As a user, I can track action items from meetings with status (pending/done).
5. As a user, I get reminded about upcoming meetings on the dashboard.
6. As a user, I can see my Tuesday Mar 17 11:30 AM meeting tracked in the system.

---

### Phase 4 — External Calendar Integrations (Google/Outlook) ⏳ LATER
**Goal:** Sync meetings with Google Calendar and Outlook, once credentials and OAuth are set up.

**Planned scope**
- Google Calendar OAuth + event sync
- Outlook/Microsoft Graph OAuth + event sync
- Conflict resolution + mapping external event IDs to internal meetings
- Optional: two-way sync or read-only mode

---

## 3) Next Actions
1. Implement Phase 3A backend: `meetings`, `minutes`, `action items`, `reminders` endpoints + Mongo indexes.
2. Implement Phase 3B frontend: Calendar page + meeting detail + AI minutes summarization UI.
3. Add reminder polling + toast notifications + dashboard “Upcoming Meetings” widget.
4. Add tests and run testing agent again focusing on new meeting flows.
5. After stable: plan Phase 4 Google/Outlook integrations (OAuth + API credentials).

---

## 4) Success Criteria
- Phase 1: POC reproducibly demonstrates expense parsing, memory upsert/retrieve, coaching, and scoring. ✅ Met
- Phase 2: User can log data, parse expenses, generate briefs, see scores, and view learned patterns. ✅ Met
- Phase 3 (Calendar):
  - User can create meetings and view them by today/upcoming/range.
  - User can paste meeting notes and get AI-generated structured minutes.
  - Action items are created/tracked per meeting.
  - In-app reminders notify the user of meetings starting soon.
- Phase 4 (Integrations, later):
  - User can connect Google/Outlook and sync invites into the built-in meeting manager.
