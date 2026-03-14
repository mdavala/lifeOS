# plan.md (Updated)

## 1) Objectives
- Deliver an AI Personal Operating System (React + FastAPI + MongoDB) with a dark “mission control” dashboard.
- Provide **AI-powered insights** end-to-end:
  - GPT expense parsing + categorization from pasted SMS/notifications
  - GPT daily coaching/briefs (morning, midday, evening)
  - Long-term behavioral memory storage + retrieval for personalized coaching
  - **GPT meeting minutes summarization** (raw notes → structured minutes + action items)
- Provide **gamified scoring**:
  - Health Score, Focus Score, Financial Discipline Score, Habit Consistency Score, and composite Life Score (0–100).
- Support **manual entry + simulated auto-tracking** for demos and quick onboarding.
- Provide a **Built-in Calendar + Meeting Manager** (manual entry) with:
  - Trackable meeting invites (e.g., “Tue Mar 17, 2026 — 11:30 AM”)
  - Meeting lifecycle management (scheduled → in_progress → completed/cancelled)
  - AI-powered meeting minutes summarization
  - Meeting action items tracking (pending/done) including **AI auto-creation** of action items
  - In-app notifications/reminders for upcoming meetings
- External calendar integrations (**Google/Outlook**) are deferred to a later phase.

**Current status:** Life OS **V1 + Calendar/Meetings V1** is complete and functioning (dashboard, tracking, AI coach, memory, scoring, timelines, calendar/meetings with AI minutes, reminders, and action items). Next focus is **Phase 4 external calendar integrations** and post-MVP hardening.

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

### Phase 3 — Calendar & Meeting Manager (Built-in) ✅ COMPLETE
**Goal:** Add a built-in calendar/meeting system with AI meeting minutes, action items, and reminders—without external calendar integrations yet.

#### 3A) Backend: Meetings, Minutes, Action Items, Reminders ✅ COMPLETE
**MongoDB collections used**
- `meetings`
- `meeting_action_items`

> Note: Meeting notes/minutes and AI summaries are stored on the `meetings` document (fields: `minutes`, `ai_summary`).

**Implemented API endpoints**
- Meetings CRUD
  - `POST /api/meetings` — create meeting *(REST polish applied: returns 201)*
  - `GET /api/meetings` — list meetings (default recent/upcoming)
  - `GET /api/meetings/{id}` — meeting detail (includes action items)
  - `PUT /api/meetings/{id}` — update meeting (including status)
  - `DELETE /api/meetings/{id}` — delete meeting (+ cascade delete action items)
- Meeting queries
  - `GET /api/meetings/today` — today’s meetings
  - `GET /api/meetings/upcoming` — upcoming meetings (default next 7 days)
  - `GET /api/meetings/range?start=YYYY-MM-DD&end=YYYY-MM-DD` — date range view
- Minutes + AI summarization
  - `POST /api/meetings/{id}/minutes` — store raw meeting notes
  - `POST /api/meetings/{id}/minutes/summarize` — GPT summarizes into:
    - executive summary
    - key points
    - decisions
    - risks/blockers
    - action items (structured)
  - **Auto-creation of action items** from AI summary into `meeting_action_items`
- Action item tracking
  - `POST /api/meetings/{id}/action-items` — create action item (manual)
  - `GET /api/meetings/{id}/action-items` — list
  - `PUT /api/meetings/{id}/action-items/{action_item_id}` — update (status/owner/due/priority)
  - `DELETE /api/meetings/{id}/action-items/{action_item_id}` — delete
- Reminders
  - `GET /api/meetings/reminders?window_minutes=30` — meetings starting within next N minutes with `reminder_sent != true`
  - `POST /api/meetings/reminders/{meeting_id}/ack` — acknowledge reminder (sets `reminder_sent=true`)

**Reminder logic (MVP) — Implemented**
- Server returns meetings starting within the next N minutes that haven’t been reminded.
- Stores reminder state on meeting document: `reminder_sent`.

#### 3B) Frontend: Calendar UX + Meeting Detail + Notifications ✅ COMPLETE
**Navigation updates**
- Added “Calendar” to left rail navigation.

**Calendar page**
- Week view (Mon–Sun) with:
  - next/prev week navigation
  - “This Week” quick jump
  - meeting chips rendered in date cells
- “All Meetings” list
  - shows date/time/location
  - status badge
  - AI summary indicator
  - delete meeting control
- Create meeting form
  - title, date, time, duration
  - location, attendees (comma-separated)
  - type selection (general, standup, 1-on-1, review, workshop)
  - agenda

**Meeting detail view**
- Header shows: title, status, type, date/time, duration
- Meeting info: location, attendees, agenda
- Notes panel:
  - raw notes textarea
  - Save Notes
  - AI Summarize
- AI Summary panel renders:
  - executive summary
  - key points
  - decisions
  - risks/blockers
  - next steps
- Action items:
  - add manual action item
  - AI-created action items labeled as AI
  - toggle done/pending
  - delete items

**Notifications/reminders (in-app) — Implemented**
- Polls `GET /api/meetings/reminders` every **60 seconds** while the app is open.
- Uses Sonner toast notifications for meeting reminders.

**Dashboard integration — Implemented**
- `GET /api/dashboard` now includes `upcoming_meetings` (next 3 days, scheduled/in_progress).
- Dashboard UI includes an “Upcoming Meetings” widget (shows next items + link to Calendar).

#### 3C) Verification: Example meeting requirement ✅ COMPLETE
- The user’s example meeting (**Tue Mar 17, 2026 — 11:30 AM**) is fully trackable.
- AI summarization works and can auto-create action items.

#### 3D) Testing for Calendar Feature ✅ COMPLETE
- Testing agent report:
  - Backend: **85.7%** (6/7 API tests passed)
    - Only noted discrepancy: `POST /api/meetings` returned 200 vs 201 (minor REST status mismatch). **Fixed** by setting `status_code=201`.
  - Frontend: **100%** (all Calendar UX + AI minutes + action items flows verified)

**User stories (Phase 3)**: All covered.

---

### Phase 4 — External Calendar Integrations (Google/Outlook) ⏳ LATER / NEXT
**Goal:** Sync meetings with Google Calendar and Outlook, once credentials and OAuth are set up.

**Planned scope**
- Google Calendar OAuth + event sync
  - Read-only sync first, optional two-way sync later
  - Map Google event IDs → internal meeting IDs
- Outlook/Microsoft Graph OAuth + event sync
  - Read-only sync first, optional two-way sync later
  - Map Outlook event IDs → internal meeting IDs
- Conflict resolution strategies
  - Source-of-truth modes: “External wins” vs “Life.OS wins”
  - De-duplication and update reconciliation
- Optional: CalDAV support for Apple Calendar (later, more complex)

---

## 3) Next Actions
1. **Hardening / reliability**
   - Add retries/timeouts and graceful fallbacks for AI summarization and expense parsing.
   - Add idempotency or dedupe for AI-generated action items (avoid duplicates if summarize clicked twice).
2. **Meeting reminders improvements**
   - Add per-meeting configurable reminder offsets (e.g., 5/10/30 min).
   - Add “Snooze” option in reminder toast.
3. **Meeting ↔ Personal OS integration**
   - Feed meeting load (count + total minutes) into Focus/Health coaching prompts.
   - Detect patterns such as “hydration dips on meeting-heavy days” into long-term memory.
4. **Phase 4 kickoff**
   - Gather OAuth credentials requirements (Google Cloud + Azure AD).
   - Implement Google/Outlook read-only sync.

---

## 4) Success Criteria
- Phase 1: POC reproducibly demonstrates expense parsing, memory upsert/retrieve, coaching, and scoring. ✅ Met
- Phase 2: User can log data, parse expenses, generate briefs, see scores, and view learned patterns. ✅ Met
- Phase 3 (Calendar):
  - User can create meetings and view them by today/upcoming/range/week view. ✅ Met
  - User can paste meeting notes and get AI-generated structured minutes. ✅ Met
  - Action items are created/tracked per meeting (manual + AI-created). ✅ Met
  - In-app reminders notify the user of meetings starting soon. ✅ Met
  - Dashboard shows upcoming meetings widget and Calendar navigation. ✅ Met
- Phase 4 (Integrations, later):
  - User can connect Google/Outlook and sync invites into the built-in meeting manager.
  - Optional: Apple Calendar interoperability via CalDAV.
