# plan.md

## 1) Objectives
- Deliver an AI Personal Operating System (React + FastAPI + MongoDB) with a dark “mission control” dashboard.
- Prove the **core AI workflow** end-to-end: (a) GPT coaching/briefs, (b) GPT expense parsing + categorization, (c) **long-term behavioral memory** write/read, (d) **daily scores** computation.
- Build an MVP V1 that supports manual entry + simulated auto-tracking, daily interactions, and gamified scoring.
- Incrementally expand to richer analytics, pattern detection, and reliability; then harden with testing.

---

## 2) Implementation Steps

### Phase 1 — Core POC (Isolation: prove the hard parts)
**Goal:** Validate OpenAI + memory + scoring + expense parsing in a minimal Python/FastAPI sandbox before building the full app.

**Websearch / best-practice checks**
- Verify current OpenAI API patterns for: structured outputs/JSON mode, tool calling, and prompt+response best practices.
- Verify recommended patterns for “LLM + long-term memory” (summary memory, event memory, embedding-based retrieval) suitable for MongoDB.

**POC build**
- Create a minimal FastAPI service with endpoints:
  - `POST /ai/expense/parse` (SMS text → {amount, merchant, category, confidence})
  - `POST /ai/coach/daily` (recent logs + retrieved memories → coaching text + 3 nudges)
  - `POST /memory/upsert` (store pattern memory items)
  - `GET /memory/retrieve` (retrieve relevant memories by domain + recency + similarity)
  - `POST /score/compute` (day logs → Health/Focus/Finance/Habit + Life score)
- MongoDB collections for POC: `events`, `memories`, `daily_scores`.
- Implement memory model (MVP):
  - Store “behavioral memories” as short natural-language facts + metadata (domain, tags, first_seen, last_seen, evidence_count).
  - Retrieval MVP: keyword/tag match + recency weighting; (optional stretch) embeddings.
- Implement scoring MVP (0–100): deterministic functions per domain + weighted composite for Life score.

**POC testing (must pass before Phase 2)**
- Provide a Python test script to:
  - Send sample SMS strings and verify valid JSON output + category.
  - Write 3–5 memory facts and verify retrieval relevance.
  - Generate a daily brief using retrieved memory.
  - Compute scores for a sample day and verify stable ranges.

**Exit criteria (Phase 1)**
- All POC endpoints return valid, schema-checked JSON.
- Expense parsing works on at least 20 sample SMS strings with acceptable categorization.
- Coaching response consistently references retrieved memory when relevant.
- Score computation is deterministic and repeatable.

**User stories (Phase 1)**
1. As a user, I can paste an SMS expense alert and get a category + confidence so I don’t manually tag spending.
2. As a user, I can receive a coaching message that references my past patterns so it feels personalized.
3. As a user, I can see my daily scores computed from my logs so I understand how I’m doing.
4. As a user, the system remembers my recurring behaviors so insights improve over time.
5. As a developer, I can run a single script to validate AI + DB integration so I don’t build on a broken core.

---

### Phase 2 — V1 App Development (MVP dashboard built around proven core)
**Goal:** Build the working product: dashboard + logging + daily interactions + long-term memory + scoring.

**Backend (FastAPI + MongoDB)**
- Core resources + endpoints (MVP):
  - Logs: `health_logs`, `productivity_logs`, `habit_logs`, `growth_logs` (create/list by date).
  - Finance: `POST /expenses/parse-and-save` (SMS → parsed + stored).
  - Scores: `POST /scores/recompute?date=YYYY-MM-DD`, `GET /scores?range=...`.
  - Briefs: `POST /briefs/generate?type=morning|midday|evening` (uses logs + memories + scores).
  - Memory: `GET /memories` + internal upsert from detectors.
- Simulated auto-tracking: server job/endpoint that generates plausible sample logs for a day/week.
- Behavioral detectors (MVP rules + AI assist):
  - Weekend wake-late, low hydration on “busy days”, spend spikes on high-meeting days.
  - Convert detections into memory facts with evidence counts.

**Frontend (React)**
- Dark mission-control UI with 4 tiles + composite:
  - Health Score, Focus Score, Financial Discipline, Habit Consistency, Life Score.
- Core screens (MVP):
  - Today Dashboard (scores + quick actions + latest brief)
  - Log Entry (sleep/water/activity/meals, focus sessions/tasks, habits, growth)
  - Expenses (paste SMS → parsed preview → save; list + filters)
  - Insights/Memory (display “What I’ve learned about you” + evidence)
  - Timeline (7/30-day charts of scores)
- Daily interaction UX:
  - Morning brief button + shows “Top 3 priorities + 2 health nudges”
  - Midday check button + reminders
  - Evening reflection button + summary + tomorrow suggestions

**End-to-end testing (1 round)**
- Validate core flows: log → score recompute → brief generation → memory update → dashboard refresh.

**User stories (Phase 2)**
1. As a user, I can open the dashboard and instantly see my 4 scores + Life score so I know where I stand.
2. As a user, I can log sleep/water/activity/meals in under 60 seconds so tracking is sustainable.
3. As a user, I can paste spending notifications and get them saved with categories so budgeting is effortless.
4. As a user, I can request a morning/midday/evening brief so I stay guided throughout the day.
5. As a user, I can view the system’s learned patterns about me so the AI feels transparent and trustworthy.

---

### Phase 3 — Feature Expansion (quality + depth + reliability)
**AI/memory upgrades**
- Add embeddings-based memory retrieval (store embedding per memory + similarity search strategy).
- Add “memory consolidation”: daily/weekly summarization of patterns; dedupe/merge similar memories.

**Analytics upgrades**
- Better detectors: procrastination proxies, sleep debt trends, hydration-vs-calendar load proxy, budget variance.
- Score tuning controls: allow user to adjust weights and targets.

**Product polish**
- Notifications (in-app) for midday check and habit reminders.
- Import/export (CSV) for expenses and logs.
- Guardrails: schema validation, retry/backoff, cost controls for GPT calls.

**Testing (1 round)**
- Regression test core flows + load test AI endpoints with batching/caching.

**User stories (Phase 3)**
1. As a user, I want the AI to recall relevant long-term patterns more accurately so coaching feels consistent.
2. As a user, I want weekly trend insights so I can adjust routines based on evidence.
3. As a user, I want spending anomaly alerts so I catch stress spending early.
4. As a user, I want to tune score weights so the Life Score reflects my priorities.
5. As a user, I want the app to feel fast and reliable even with frequent AI usage.

---

### Phase 4 — Hardening + Optional Auth (after review)
- Ask before implementing auth (it impacts agent testing). If approved:
  - Add JWT auth + per-user data isolation.
- Add background jobs for daily recompute + memory consolidation.
- Comprehensive testing: API, UI flows, edge cases (missing logs, malformed SMS, GPT failures).

**User stories (Phase 4)**
1. As a user, I want my data private with a secure login so I can use the app daily.
2. As a user, I want daily scores generated automatically so I don’t do manual recomputes.
3. As a user, I want robust handling of weird SMS formats so expense tracking never breaks.
4. As a user, I want the app to work even if AI is temporarily unavailable so I’m not blocked.
5. As a user, I want confidence that updates won’t break my core workflow.

---

## 3) Next Actions
1. Run websearch and lock OpenAI integration approach (structured outputs + retries + cost controls).
2. Implement Phase 1 POC FastAPI + Mongo + Python test script; iterate until exit criteria pass.
3. Freeze POC schemas (expense parse output, memory item, score output).
4. Build Phase 2 V1 backend + React dashboard in one integrated pass.
5. Execute 1 full end-to-end test run and fix issues before expanding features.

---

## 4) Success Criteria
- POC: reproducible script demonstrates expense parsing, memory upsert/retrieve, coaching, and scoring.
- V1: user can log data, parse expenses, generate briefs, see scores, and view learned patterns.
- Long-term memory: coaching references at least 1 relevant learned pattern when applicable.
- Scores: stable 0–100 outputs with clear drivers; Life Score updates daily and trends render.
- Reliability: graceful handling of missing data and GPT failures (fallback messaging + no crashes).
