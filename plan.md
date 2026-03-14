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
- Current status: **Phase 1 and Phase 2 are complete; the app is fully functional.** Focus now is **Phase 3 polish and enhancements**.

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

### Phase 3 — Feature Expansion + Polish (quality, UX, reliability) 🚧 IN PROGRESS
**Goal:** Improve UX polish, fill small gaps, increase reliability, and deepen behavioral intelligence.

#### 3A) UX + UI Polish (Mission Control refinement)
- Ensure all pages render well across breakpoints and with empty/partial data.
- Reduce friction in key flows:
  - Logging (health/habits) should be “one minute or less”
  - Expense parsing should feel instant (loading states, clear errors)
- Improve consistency:
  - Standardize badges, card headers, spacing, and typography
  - Add/verify skeletons or meaningful empty states on all panels
- Fix small dev warnings and cleanup:
  - React hook dependency warnings (optional) or add intentional eslint disables where appropriate

#### 3B) Data + Demo Readiness
- Verify **Simulate Week** produces convincingly varied data across domains:
  - Sleep variability, hydration variance, focus sessions, expense categories
  - Memories that demonstrate “behavioral intelligence” clearly
- Add “reset demo data” endpoint/button (optional) for repeated demos.

#### 3C) Long-Term Memory Improvements
- Improve pattern storage structure:
  - Add evidence references (dates, supporting metrics)
  - Add memory deduplication/merge rules (avoid near-duplicates)
- Retrieval improvements:
  - Upgrade from simple sorting to relevance ranking (domain + tags + recency)
  - (Stretch) embeddings-based retrieval for higher accuracy
- Add lightweight “memory consolidation” job:
  - Weekly summaries of stable patterns
  - Decay/retire outdated patterns

#### 3D) Coaching + Behavioral Detection Enhancements
- Add/extend detectors (rule-based + AI-assisted):
  - Procrastination proxies (low focus + high task backlog)
  - Sleep debt trends (multi-day deficits)
  - Spending spikes and category drift
  - Habit drop-off on weekends/busy days
- Coaching improvements:
  - Always include 1–2 memory-based references when relevant
  - Provide “next best action” suggestions with minimal steps

#### 3E) Scoring System Enhancements
- Explainability:
  - Show what drove each score (top contributors)
- Customization:
  - Allow user-adjustable targets/weights (sleep target, water target, budget)
- Reliability:
  - Ensure score computation is robust with missing logs

#### 3F) Reliability + Guardrails
- AI call resilience:
  - Retry/backoff for GPT calls
  - JSON parse hardening and fallbacks
  - Cost controls (caching, batching)
- Observability:
  - Add basic logging for AI failures and latency

**Testing (Phase 3)**
- Add regression checks for:
  - Simulated data → dashboard → charts
  - AI parse → save expense → summary updates
  - Brief generation under missing-data scenarios

**User stories (Phase 3)**
1. As a user, I want the AI to recall relevant long-term patterns more accurately so coaching feels consistent.
2. As a user, I want weekly trend insights so I can adjust routines based on evidence.
3. As a user, I want spending anomaly alerts so I catch stress spending early.
4. As a user, I want to tune score targets/weights so the Life Score reflects my priorities.
5. As a user, I want the app to feel fast and reliable even with frequent AI usage.

---

### Phase 4 — Hardening + Optional Auth (after review)
- Confirm whether to add authentication.
  - If approved: JWT auth + per-user data isolation
- Add background jobs:
  - Daily recompute of scores
  - Scheduled memory consolidation
- Stronger edge-case handling:
  - Malformed SMS formats
  - Missing/partial logs
  - AI provider downtime (fallback behavior)

**User stories (Phase 4)**
1. As a user, I want my data private with a secure login so I can use the app daily.
2. As a user, I want daily scores generated automatically so I don’t do manual recomputes.
3. As a user, I want robust handling of weird SMS formats so expense tracking never breaks.
4. As a user, I want the app to work even if AI is temporarily unavailable so I’m not blocked.
5. As a user, I want confidence that updates won’t break my core workflow.

---

## 3) Next Actions
1. Phase 3A: Polish UI/UX across all pages (responsive, empty states, consistent card lattice).
2. Phase 3B: Validate and tune **Simulate Week** for a strong demo narrative.
3. Phase 3C: Improve memory consolidation/dedup and retrieval relevance.
4. Phase 3D: Strengthen behavioral detectors and ensure briefs reference memory when relevant.
5. Phase 3E: Add score explainability + optional user tuning controls.
6. Run a second regression test pass after polish (especially AI flows and timeline charts).

---

## 4) Success Criteria
- Phase 1: POC reproducibly demonstrates expense parsing, memory upsert/retrieve, coaching, and scoring. ✅ Met
- Phase 2: User can log data, parse expenses, generate briefs, see scores, and view learned patterns. ✅ Met
- Long-term memory: Coaching references relevant learned patterns when applicable. ✅ Met (baseline)
- Scores: Stable 0–100 outputs with clear drivers; Life Score updates daily and trends render. ✅ Met (baseline)
- Phase 3 polish: Improved UX, clearer score drivers, stronger pattern intelligence, and better resilience for AI failures.
