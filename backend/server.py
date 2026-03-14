import os
import json
from datetime import datetime, timedelta
from typing import Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId

load_dotenv()

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "life_os_db")

# MongoDB setup
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]


def serialize_doc(doc):
    """Convert MongoDB document to JSON-serializable dict."""
    if doc is None:
        return None
    result = {}
    for key, value in doc.items():
        if isinstance(value, ObjectId):
            result[key] = str(value)
        elif isinstance(value, datetime):
            result[key] = value.isoformat()
        elif isinstance(value, list):
            result[key] = [serialize_doc(v) if isinstance(v, dict) else (str(v) if isinstance(v, ObjectId) else (v.isoformat() if isinstance(v, datetime) else v)) for v in value]
        elif isinstance(value, dict):
            result[key] = serialize_doc(value)
        else:
            result[key] = value
    return result


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create indexes
    await db["health_logs"].create_index("date")
    await db["productivity_logs"].create_index("date")
    await db["habits"].create_index("name")
    await db["habit_logs"].create_index([("habit_id", 1), ("date", 1)])
    await db["expenses"].create_index("date")
    await db["daily_scores"].create_index("date", unique=True)
    await db["memories"].create_index([("domain", 1), ("evidence_count", -1)])
    await db["briefs"].create_index([("type", 1), ("date", 1)])
    await db["tasks"].create_index("status")
    await db["meetings"].create_index([("date", 1), ("start_time", 1)])
    await db["meetings"].create_index("status")
    await db["meeting_action_items"].create_index("meeting_id")
    yield


app = FastAPI(title="Life OS API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ================= MODELS =================

class HealthLogCreate(BaseModel):
    date: str = Field(default_factory=lambda: datetime.utcnow().strftime("%Y-%m-%d"))
    sleep_hours: float = 0
    sleep_quality: int = 5  # 1-10
    water_glasses: int = 0
    exercise_minutes: int = 0
    exercise_type: str = ""
    meals_logged: int = 0
    meal_notes: str = ""


class TaskCreate(BaseModel):
    title: str
    priority: str = "medium"  # low, medium, high
    category: str = "general"
    due_date: Optional[str] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    category: Optional[str] = None


class FocusSessionCreate(BaseModel):
    duration_minutes: int
    tag: str = "deep_work"
    notes: str = ""
    date: str = Field(default_factory=lambda: datetime.utcnow().strftime("%Y-%m-%d"))


class HabitCreate(BaseModel):
    name: str
    category: str = "general"  # health, productivity, wellness, learning
    target_frequency: str = "daily"  # daily, weekdays, custom
    icon: str = "circle"


class ExpenseSMSParse(BaseModel):
    sms_text: str


class BriefRequest(BaseModel):
    brief_type: str = "morning"  # morning, midday, evening


class GoalCreate(BaseModel):
    title: str
    domain: str = "personal"  # health, productivity, finance, personal
    target_date: Optional[str] = None
    milestones: list = []


class WaterLogCreate(BaseModel):
    glasses: int = 1
    date: str = Field(default_factory=lambda: datetime.utcnow().strftime("%Y-%m-%d"))


class MemoryCreate(BaseModel):
    pattern: str
    domain: str = "general"
    tags: list = []


class MeetingCreate(BaseModel):
    title: str
    date: str  # YYYY-MM-DD
    start_time: str  # HH:MM (24h format)
    duration_minutes: int = 60
    location: str = ""
    attendees: list = []
    description: str = ""
    agenda: str = ""
    meeting_type: str = "general"  # general, standup, 1on1, review, workshop


class MeetingUpdate(BaseModel):
    title: Optional[str] = None
    date: Optional[str] = None
    start_time: Optional[str] = None
    duration_minutes: Optional[int] = None
    location: Optional[str] = None
    attendees: Optional[list] = None
    description: Optional[str] = None
    agenda: Optional[str] = None
    status: Optional[str] = None  # scheduled, in_progress, completed, cancelled
    meeting_type: Optional[str] = None


class MeetingMinutesCreate(BaseModel):
    raw_notes: str


class MeetingActionItemCreate(BaseModel):
    title: str
    assignee: str = ""
    due_date: Optional[str] = None
    priority: str = "medium"  # low, medium, high


class MeetingActionItemUpdate(BaseModel):
    title: Optional[str] = None
    assignee: Optional[str] = None
    due_date: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None  # pending, in_progress, done


# ================= HEALTH ENDPOINTS =================

@app.post("/api/health/log")
async def create_health_log(log: HealthLogCreate):
    doc = log.model_dump()
    doc["created_at"] = datetime.utcnow()
    # Upsert by date
    result = await db["health_logs"].update_one(
        {"date": doc["date"]},
        {"$set": doc},
        upsert=True
    )
    return {"status": "ok", "date": doc["date"]}


@app.get("/api/health/log")
async def get_health_log(date: str = None):
    if not date:
        date = datetime.utcnow().strftime("%Y-%m-%d")
    doc = await db["health_logs"].find_one({"date": date})
    if doc:
        return serialize_doc(doc)
    return {"date": date, "sleep_hours": 0, "sleep_quality": 5, "water_glasses": 0, "exercise_minutes": 0, "exercise_type": "", "meals_logged": 0, "meal_notes": ""}


@app.get("/api/health/logs")
async def get_health_logs(days: int = 7):
    start = (datetime.utcnow() - timedelta(days=days)).strftime("%Y-%m-%d")
    cursor = db["health_logs"].find({"date": {"$gte": start}}).sort("date", 1)
    logs = []
    async for doc in cursor:
        logs.append(serialize_doc(doc))
    return logs


@app.post("/api/health/water")
async def log_water(log: WaterLogCreate):
    """Quick water logging - adds glasses to today's count."""
    result = await db["health_logs"].update_one(
        {"date": log.date},
        {"$inc": {"water_glasses": log.glasses}, "$set": {"created_at": datetime.utcnow()}},
        upsert=True
    )
    doc = await db["health_logs"].find_one({"date": log.date})
    return {"status": "ok", "water_glasses": doc.get("water_glasses", 0) if doc else log.glasses}


# ================= PRODUCTIVITY ENDPOINTS =================

@app.post("/api/tasks")
async def create_task(task: TaskCreate):
    doc = task.model_dump()
    doc["status"] = "pending"
    doc["created_at"] = datetime.utcnow()
    doc["completed_at"] = None
    result = await db["tasks"].insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return serialize_doc(doc)


@app.get("/api/tasks")
async def get_tasks(status: str = None):
    query = {}
    if status:
        query["status"] = status
    cursor = db["tasks"].find(query).sort("created_at", -1)
    tasks = []
    async for doc in cursor:
        tasks.append(serialize_doc(doc))
    return tasks


@app.put("/api/tasks/{task_id}")
async def update_task(task_id: str, update: TaskUpdate):
    update_dict = {k: v for k, v in update.model_dump().items() if v is not None}
    if "status" in update_dict and update_dict["status"] == "completed":
        update_dict["completed_at"] = datetime.utcnow()
    await db["tasks"].update_one({"_id": ObjectId(task_id)}, {"$set": update_dict})
    doc = await db["tasks"].find_one({"_id": ObjectId(task_id)})
    return serialize_doc(doc)


@app.delete("/api/tasks/{task_id}")
async def delete_task(task_id: str):
    await db["tasks"].delete_one({"_id": ObjectId(task_id)})
    return {"status": "deleted"}


@app.post("/api/focus-sessions")
async def create_focus_session(session: FocusSessionCreate):
    doc = session.model_dump()
    doc["created_at"] = datetime.utcnow()
    result = await db["focus_sessions"].insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return serialize_doc(doc)


@app.get("/api/focus-sessions")
async def get_focus_sessions(date: str = None):
    query = {}
    if date:
        query["date"] = date
    cursor = db["focus_sessions"].find(query).sort("created_at", -1).limit(20)
    sessions = []
    async for doc in cursor:
        sessions.append(serialize_doc(doc))
    return sessions


# ================= HABITS ENDPOINTS =================

@app.post("/api/habits")
async def create_habit(habit: HabitCreate):
    doc = habit.model_dump()
    doc["created_at"] = datetime.utcnow()
    doc["current_streak"] = 0
    doc["best_streak"] = 0
    doc["total_completions"] = 0
    result = await db["habits"].insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return serialize_doc(doc)


@app.get("/api/habits")
async def get_habits():
    cursor = db["habits"].find().sort("created_at", 1)
    habits = []
    async for doc in cursor:
        habits.append(serialize_doc(doc))
    return habits


@app.post("/api/habits/{habit_id}/toggle")
async def toggle_habit(habit_id: str, date: str = None):
    if not date:
        date = datetime.utcnow().strftime("%Y-%m-%d")
    
    existing = await db["habit_logs"].find_one({"habit_id": habit_id, "date": date})
    
    if existing:
        await db["habit_logs"].delete_one({"_id": existing["_id"]})
        await db["habits"].update_one(
            {"_id": ObjectId(habit_id)},
            {"$inc": {"current_streak": -1, "total_completions": -1}}
        )
        return {"completed": False, "date": date}
    else:
        await db["habit_logs"].insert_one({
            "habit_id": habit_id,
            "date": date,
            "created_at": datetime.utcnow()
        })
        habit = await db["habits"].find_one({"_id": ObjectId(habit_id)})
        new_streak = (habit.get("current_streak", 0) if habit else 0) + 1
        best = max(new_streak, habit.get("best_streak", 0) if habit else 0)
        await db["habits"].update_one(
            {"_id": ObjectId(habit_id)},
            {"$set": {"current_streak": new_streak, "best_streak": best}, "$inc": {"total_completions": 1}}
        )
        return {"completed": True, "date": date, "streak": new_streak}


@app.get("/api/habits/logs")
async def get_habit_logs(date: str = None, days: int = 7):
    if not date:
        date = datetime.utcnow().strftime("%Y-%m-%d")
    start = (datetime.strptime(date, "%Y-%m-%d") - timedelta(days=days)).strftime("%Y-%m-%d")
    cursor = db["habit_logs"].find({"date": {"$gte": start, "$lte": date}})
    logs = []
    async for doc in cursor:
        logs.append(serialize_doc(doc))
    return logs


@app.delete("/api/habits/{habit_id}")
async def delete_habit(habit_id: str):
    await db["habits"].delete_one({"_id": ObjectId(habit_id)})
    await db["habit_logs"].delete_many({"habit_id": habit_id})
    return {"status": "deleted"}


# ================= EXPENSES ENDPOINTS =================

@app.post("/api/expenses/parse")
async def parse_expense(req: ExpenseSMSParse):
    from ai_service import parse_expense_sms
    try:
        parsed = await parse_expense_sms(req.sms_text)
        return {"status": "ok", "parsed": parsed, "original_sms": req.sms_text}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse SMS: {str(e)}")


@app.post("/api/expenses/save")
async def save_expense(expense: dict):
    expense["created_at"] = datetime.utcnow()
    if "date" not in expense or not expense["date"]:
        expense["date"] = datetime.utcnow().strftime("%Y-%m-%d")
    result = await db["expenses"].insert_one(expense)
    expense["_id"] = str(result.inserted_id)
    return serialize_doc(expense)


@app.post("/api/expenses/parse-and-save")
async def parse_and_save_expense(req: ExpenseSMSParse):
    from ai_service import parse_expense_sms
    try:
        parsed = await parse_expense_sms(req.sms_text)
        parsed["original_sms"] = req.sms_text
        parsed["created_at"] = datetime.utcnow()
        if not parsed.get("date"):
            parsed["date"] = datetime.utcnow().strftime("%Y-%m-%d")
        result = await db["expenses"].insert_one(parsed)
        parsed["_id"] = str(result.inserted_id)
        return serialize_doc(parsed)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse/save: {str(e)}")


@app.get("/api/expenses")
async def get_expenses(days: int = 30):
    start = (datetime.utcnow() - timedelta(days=days)).strftime("%Y-%m-%d")
    cursor = db["expenses"].find({"date": {"$gte": start}}).sort("date", -1)
    expenses = []
    async for doc in cursor:
        expenses.append(serialize_doc(doc))
    return expenses


@app.get("/api/expenses/summary")
async def get_expense_summary(days: int = 30):
    start = (datetime.utcnow() - timedelta(days=days)).strftime("%Y-%m-%d")
    cursor = db["expenses"].find({"date": {"$gte": start}})
    total = 0
    by_category = {}
    count = 0
    async for doc in cursor:
        amount = doc.get("amount", 0)
        total += amount
        cat = doc.get("category", "other")
        by_category[cat] = by_category.get(cat, 0) + amount
        count += 1
    return {"total_spent": total, "by_category": by_category, "transaction_count": count, "days": days}


# ================= SCORES ENDPOINTS =================

@app.post("/api/scores/compute")
async def compute_scores(date: str = None):
    from score_service import compute_all_scores
    if not date:
        date = datetime.utcnow().strftime("%Y-%m-%d")

    # Gather data for the date
    health_log = await db["health_logs"].find_one({"date": date}) or {}
    
    # Get tasks for the day
    all_tasks = await db["tasks"].find().to_list(100)
    completed_tasks = [t for t in all_tasks if t.get("status") == "completed"]
    
    # Get focus sessions
    focus_sessions = await db["focus_sessions"].find({"date": date}).to_list(100)
    focus_minutes = sum(s.get("duration_minutes", 0) for s in focus_sessions)
    
    # Get habits
    all_habits = await db["habits"].find().to_list(100)
    today_habit_logs = await db["habit_logs"].find({"date": date}).to_list(100)
    avg_streak = sum(h.get("current_streak", 0) for h in all_habits) / max(1, len(all_habits))
    
    # Get expenses
    expenses = await db["expenses"].find({"date": date}).to_list(100)
    total_spent = sum(e.get("amount", 0) for e in expenses)
    
    health_data = {
        "sleep_hours": health_log.get("sleep_hours", 0),
        "sleep_target": 8,
        "water_glasses": health_log.get("water_glasses", 0),
        "water_target": 8,
        "exercise_minutes": health_log.get("exercise_minutes", 0),
        "exercise_target": 45,
        "meals_logged": health_log.get("meals_logged", 0),
        "meals_target": 3
    }
    
    productivity_data = {
        "focus_minutes": focus_minutes,
        "focus_target": 240,
        "tasks_completed": len(completed_tasks),
        "tasks_total": max(1, len(all_tasks)),
        "interruptions": 0,
        "deep_work_sessions": len(focus_sessions)
    }
    
    finance_data = {
        "total_spent": total_spent,
        "daily_budget": 100,
        "unnecessary_spending": 0
    }
    
    habit_data = {
        "habits_completed": len(today_habit_logs),
        "habits_total": max(1, len(all_habits)),
        "streak_days": int(avg_streak),
        "max_streak": 30
    }
    
    scores = compute_all_scores(health_data, productivity_data, finance_data, habit_data)
    scores["date"] = date
    
    # Upsert
    await db["daily_scores"].update_one(
        {"date": date},
        {"$set": scores},
        upsert=True
    )
    
    return scores


@app.get("/api/scores")
async def get_scores(date: str = None):
    if not date:
        date = datetime.utcnow().strftime("%Y-%m-%d")
    doc = await db["daily_scores"].find_one({"date": date})
    if doc:
        return serialize_doc(doc)
    # Compute on the fly if not found
    return await compute_scores(date)


@app.get("/api/scores/history")
async def get_score_history(days: int = 7):
    start = (datetime.utcnow() - timedelta(days=days)).strftime("%Y-%m-%d")
    cursor = db["daily_scores"].find({"date": {"$gte": start}}).sort("date", 1)
    scores = []
    async for doc in cursor:
        scores.append(serialize_doc(doc))
    return scores


# ================= MEMORIES ENDPOINTS =================

@app.get("/api/memories")
async def get_memories(domain: str = None):
    query = {}
    if domain:
        query["domain"] = domain
    cursor = db["memories"].find(query).sort("evidence_count", -1)
    memories = []
    async for doc in cursor:
        memories.append(serialize_doc(doc))
    return memories


@app.post("/api/memories")
async def create_memory(memory: MemoryCreate):
    doc = memory.model_dump()
    doc["evidence_count"] = 1
    doc["first_seen"] = datetime.utcnow().isoformat()
    doc["last_seen"] = datetime.utcnow().isoformat()
    doc["created_at"] = datetime.utcnow()
    result = await db["memories"].insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return serialize_doc(doc)


@app.post("/api/memories/analyze")
async def analyze_and_store_patterns():
    """Run AI pattern analysis on recent data and store new memories."""
    from ai_service import analyze_patterns
    
    # Gather recent data summary
    today = datetime.utcnow().strftime("%Y-%m-%d")
    week_ago = (datetime.utcnow() - timedelta(days=7)).strftime("%Y-%m-%d")
    
    health_logs = await db["health_logs"].find({"date": {"$gte": week_ago}}).to_list(100)
    expenses = await db["expenses"].find({"date": {"$gte": week_ago}}).to_list(100)
    tasks = await db["tasks"].find().to_list(100)
    habits = await db["habits"].find().to_list(100)
    habit_logs = await db["habit_logs"].find({"date": {"$gte": week_ago}}).to_list(100)
    focus_sessions = await db["focus_sessions"].find({"date": {"$gte": week_ago}}).to_list(100)
    
    logs_summary = {
        "health_logs": [{"date": l.get("date"), "sleep": l.get("sleep_hours"), "water": l.get("water_glasses"), "exercise": l.get("exercise_minutes")} for l in health_logs],
        "expenses": [{"date": e.get("date"), "amount": e.get("amount"), "category": e.get("category")} for e in expenses],
        "tasks_completed": len([t for t in tasks if t.get("status") == "completed"]),
        "tasks_pending": len([t for t in tasks if t.get("status") == "pending"]),
        "habits_count": len(habits),
        "habit_completions_this_week": len(habit_logs),
        "focus_sessions_this_week": len(focus_sessions),
        "total_focus_minutes": sum(s.get("duration_minutes", 0) for s in focus_sessions)
    }
    
    existing_memories = await db["memories"].find().to_list(100)
    existing_clean = [{"pattern": m.get("pattern"), "domain": m.get("domain")} for m in existing_memories]
    
    result = await analyze_patterns(logs_summary, existing_clean)
    
    # Store new patterns
    new_memories = []
    for p in result.get("new_patterns", []):
        doc = {
            "pattern": p["pattern"],
            "domain": p.get("domain", "general"),
            "tags": p.get("tags", []),
            "evidence_count": 1,
            "confidence": p.get("confidence", 0.5),
            "recommendation": p.get("recommendation", ""),
            "first_seen": datetime.utcnow().isoformat(),
            "last_seen": datetime.utcnow().isoformat(),
            "created_at": datetime.utcnow()
        }
        await db["memories"].insert_one(doc)
        new_memories.append(doc.get("pattern"))
    
    return {"new_patterns": len(new_memories), "patterns": new_memories, "analysis": result}


# ================= AI COACH ENDPOINTS =================

@app.post("/api/coach/brief")
async def generate_brief(req: BriefRequest):
    from ai_service import generate_daily_brief
    
    today = datetime.utcnow().strftime("%Y-%m-%d")
    
    # Gather today's data
    health_log = await db["health_logs"].find_one({"date": today}) or {}
    tasks = await db["tasks"].find().to_list(100)
    focus_sessions = await db["focus_sessions"].find({"date": today}).to_list(100)
    expenses = await db["expenses"].find({"date": today}).to_list(100)
    habits = await db["habits"].find().to_list(100)
    habit_logs_today = await db["habit_logs"].find({"date": today}).to_list(100)
    
    today_data = {
        "sleep_hours": health_log.get("sleep_hours", 0),
        "water_glasses": health_log.get("water_glasses", 0),
        "exercise_minutes": health_log.get("exercise_minutes", 0),
        "meals_logged": health_log.get("meals_logged", 0),
        "tasks_completed": len([t for t in tasks if t.get("status") == "completed"]),
        "tasks_pending": len([t for t in tasks if t.get("status") == "pending"]),
        "focus_minutes": sum(s.get("duration_minutes", 0) for s in focus_sessions),
        "total_spent": sum(e.get("amount", 0) for e in expenses),
        "habits_done": len(habit_logs_today),
        "habits_total": len(habits),
        "day_of_week": datetime.utcnow().strftime("%A"),
    }
    
    # Get memories
    memories = await db["memories"].find().sort("evidence_count", -1).to_list(20)
    memories_clean = [{"pattern": m.get("pattern"), "domain": m.get("domain"), "evidence_count": m.get("evidence_count", 1)} for m in memories]
    
    # Get scores
    scores = await db["daily_scores"].find_one({"date": today}) or {}
    scores_clean = {k: v for k, v in scores.items() if "score" in str(k)}
    
    brief = await generate_daily_brief(req.brief_type, today_data, memories_clean, scores_clean)
    
    # Save brief
    brief_doc = {
        "type": req.brief_type,
        "date": today,
        "content": brief,
        "created_at": datetime.utcnow()
    }
    await db["briefs"].insert_one(brief_doc)
    
    return {"brief": brief, "type": req.brief_type, "date": today}


@app.get("/api/coach/briefs")
async def get_briefs(brief_type: str = None, days: int = 7):
    start = (datetime.utcnow() - timedelta(days=days)).strftime("%Y-%m-%d")
    query = {"date": {"$gte": start}}
    if brief_type:
        query["type"] = brief_type
    cursor = db["briefs"].find(query).sort("created_at", -1).limit(20)
    briefs = []
    async for doc in cursor:
        briefs.append(serialize_doc(doc))
    return briefs


# ================= GOALS ENDPOINTS =================

@app.post("/api/goals")
async def create_goal(goal: GoalCreate):
    doc = goal.model_dump()
    doc["status"] = "active"
    doc["progress"] = 0
    doc["created_at"] = datetime.utcnow()
    result = await db["goals"].insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return serialize_doc(doc)


@app.get("/api/goals")
async def get_goals():
    cursor = db["goals"].find().sort("created_at", -1)
    goals = []
    async for doc in cursor:
        goals.append(serialize_doc(doc))
    return goals


@app.put("/api/goals/{goal_id}")
async def update_goal(goal_id: str, progress: int = None, status: str = None):
    update = {}
    if progress is not None:
        update["progress"] = progress
    if status:
        update["status"] = status
    await db["goals"].update_one({"_id": ObjectId(goal_id)}, {"$set": update})
    doc = await db["goals"].find_one({"_id": ObjectId(goal_id)})
    return serialize_doc(doc)


# ================= DASHBOARD SUMMARY =================

@app.get("/api/dashboard")
async def get_dashboard():
    """Get all dashboard data in one call."""
    today = datetime.utcnow().strftime("%Y-%m-%d")
    
    # Health
    health_log = await db["health_logs"].find_one({"date": today}) or {}
    
    # Tasks
    all_tasks = await db["tasks"].find().to_list(100)
    pending_tasks = [t for t in all_tasks if t.get("status") == "pending"]
    completed_tasks = [t for t in all_tasks if t.get("status") == "completed"]
    
    # Focus
    focus_sessions = await db["focus_sessions"].find({"date": today}).to_list(100)
    focus_minutes = sum(s.get("duration_minutes", 0) for s in focus_sessions)
    
    # Habits
    habits = await db["habits"].find().to_list(100)
    habit_logs_today = await db["habit_logs"].find({"date": today}).to_list(100)
    completed_habit_ids = {l["habit_id"] for l in habit_logs_today}
    
    # Expenses
    expenses_today = await db["expenses"].find({"date": today}).to_list(100)
    total_spent_today = sum(e.get("amount", 0) for e in expenses_today)
    
    # Scores
    scores = await db["daily_scores"].find_one({"date": today})
    if not scores:
        scores = await compute_scores(today)
    else:
        scores = serialize_doc(scores)
    
    # Latest brief
    latest_brief = await db["briefs"].find_one({"date": today}, sort=[("created_at", -1)])
    
    # Memories count
    memories_count = await db["memories"].count_documents({})
    
    # Upcoming meetings (today + next 3 days)
    meeting_end = (datetime.utcnow() + timedelta(days=3)).strftime("%Y-%m-%d")
    upcoming_meetings_cursor = db["meetings"].find({
        "date": {"$gte": today, "$lte": meeting_end},
        "status": {"$in": ["scheduled", "in_progress"]}
    }).sort([("date", 1), ("start_time", 1)]).limit(5)
    upcoming_meetings = []
    async for doc in upcoming_meetings_cursor:
        upcoming_meetings.append(serialize_doc(doc))
    
    return {
        "date": today,
        "scores": scores,
        "health": {
            "sleep_hours": health_log.get("sleep_hours", 0),
            "water_glasses": health_log.get("water_glasses", 0),
            "exercise_minutes": health_log.get("exercise_minutes", 0),
            "meals_logged": health_log.get("meals_logged", 0)
        },
        "productivity": {
            "tasks_pending": len(pending_tasks),
            "tasks_completed": len(completed_tasks),
            "focus_minutes": focus_minutes,
            "deep_work_sessions": len(focus_sessions)
        },
        "habits": {
            "total": len(habits),
            "completed_today": len(habit_logs_today),
            "completed_ids": list(completed_habit_ids)
        },
        "finance": {
            "spent_today": total_spent_today,
            "transactions_today": len(expenses_today)
        },
        "latest_brief": serialize_doc(latest_brief) if latest_brief else None,
        "memories_count": memories_count,
        "upcoming_meetings": upcoming_meetings
    }


# ================= SIMULATE DATA =================

@app.post("/api/simulate/week")
async def simulate_week_data():
    """Generate simulated data for the past 7 days for demo purposes."""
    import random
    
    results = {"days_simulated": 0, "details": []}
    
    for i in range(7, 0, -1):
        date = (datetime.utcnow() - timedelta(days=i)).strftime("%Y-%m-%d")
        day_name = (datetime.utcnow() - timedelta(days=i)).strftime("%A")
        is_weekend = day_name in ["Saturday", "Sunday"]
        
        # Health log
        sleep = round(random.uniform(5.5, 9.0) if not is_weekend else random.uniform(7, 10), 1)
        water = random.randint(3, 10)
        exercise = random.choice([0, 0, 15, 30, 45, 60]) if not is_weekend else random.choice([0, 30, 60, 90])
        meals = random.randint(2, 3)
        
        await db["health_logs"].update_one(
            {"date": date},
            {"$set": {
                "date": date, "sleep_hours": sleep, "sleep_quality": random.randint(4, 9),
                "water_glasses": water, "exercise_minutes": exercise, "exercise_type": random.choice(["walking", "running", "gym", "yoga", ""]),
                "meals_logged": meals, "meal_notes": "", "created_at": datetime.utcnow()
            }},
            upsert=True
        )
        
        # Focus sessions
        num_sessions = random.randint(0, 4) if not is_weekend else random.randint(0, 1)
        for _ in range(num_sessions):
            await db["focus_sessions"].insert_one({
                "date": date, "duration_minutes": random.choice([25, 45, 60, 90]),
                "tag": random.choice(["deep_work", "study", "creative", "admin"]),
                "notes": "", "created_at": datetime.utcnow()
            })
        
        # Expenses
        num_expenses = random.randint(1, 4)
        for _ in range(num_expenses):
            cat = random.choice(["food", "transport", "shopping", "entertainment", "utilities"])
            amounts = {"food": (100, 800), "transport": (50, 300), "shopping": (200, 3000), "entertainment": (100, 1500), "utilities": (200, 2000)}
            lo, hi = amounts[cat]
            await db["expenses"].insert_one({
                "date": date, "amount": round(random.uniform(lo, hi), 2),
                "currency": "INR", "merchant": f"Sample {cat.title()} Store",
                "category": cat, "confidence": round(random.uniform(0.8, 1.0), 2),
                "description": f"Simulated {cat} expense", "created_at": datetime.utcnow()
            })
        
        # Compute scores
        from score_service import compute_all_scores
        focus_sessions_day = await db["focus_sessions"].find({"date": date}).to_list(100)
        expenses_day = await db["expenses"].find({"date": date}).to_list(100)
        all_habits = await db["habits"].find().to_list(100)
        habit_logs_day = await db["habit_logs"].find({"date": date}).to_list(100)
        
        scores = compute_all_scores(
            {"sleep_hours": sleep, "sleep_target": 8, "water_glasses": water, "water_target": 8, "exercise_minutes": exercise, "exercise_target": 45, "meals_logged": meals, "meals_target": 3},
            {"focus_minutes": sum(s.get("duration_minutes", 0) for s in focus_sessions_day), "focus_target": 240, "tasks_completed": random.randint(2, 6), "tasks_total": 7, "interruptions": random.randint(0, 5), "deep_work_sessions": len(focus_sessions_day)},
            {"total_spent": sum(e.get("amount", 0) for e in expenses_day), "daily_budget": 1500, "unnecessary_spending": random.randint(0, 500)},
            {"habits_completed": len(habit_logs_day), "habits_total": max(1, len(all_habits)), "streak_days": random.randint(0, 15), "max_streak": 30}
        )
        scores["date"] = date
        await db["daily_scores"].update_one({"date": date}, {"$set": scores}, upsert=True)
        
        results["days_simulated"] += 1
        results["details"].append({"date": date, "scores": scores})
    
    # Add some memories
    sample_memories = [
        {"pattern": "User tends to wake up later on weekends (avg 9.2hrs sleep vs 7.1hrs weekday)", "domain": "health", "tags": ["sleep", "weekend"], "evidence_count": 8},
        {"pattern": "User drinks less water on days with many focus sessions", "domain": "health", "tags": ["hydration", "focus", "busy"], "evidence_count": 5},
        {"pattern": "User tends to order food delivery more on days with low exercise", "domain": "finance", "tags": ["spending", "food", "exercise"], "evidence_count": 4},
        {"pattern": "User is most productive during morning hours (9am-12pm)", "domain": "productivity", "tags": ["focus", "morning", "peak"], "evidence_count": 12},
        {"pattern": "User's habit consistency drops on weekends", "domain": "habits", "tags": ["weekend", "consistency"], "evidence_count": 6},
    ]
    
    for mem in sample_memories:
        existing = await db["memories"].find_one({"pattern": mem["pattern"]})
        if not existing:
            mem["first_seen"] = (datetime.utcnow() - timedelta(days=30)).isoformat()
            mem["last_seen"] = datetime.utcnow().isoformat()
            mem["created_at"] = datetime.utcnow()
            await db["memories"].insert_one(mem)
    
    return results


# ================= MEETINGS ENDPOINTS =================

@app.post("/api/meetings", status_code=201)
async def create_meeting(meeting: MeetingCreate):
    doc = meeting.model_dump()
    doc["status"] = "scheduled"
    doc["minutes"] = None
    doc["ai_summary"] = None
    doc["reminder_sent"] = False
    doc["created_at"] = datetime.utcnow()
    result = await db["meetings"].insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return serialize_doc(doc)


@app.get("/api/meetings")
async def get_meetings(days: int = 30):
    start = (datetime.utcnow() - timedelta(days=7)).strftime("%Y-%m-%d")
    end = (datetime.utcnow() + timedelta(days=days)).strftime("%Y-%m-%d")
    cursor = db["meetings"].find({
        "date": {"$gte": start, "$lte": end}
    }).sort([("date", 1), ("start_time", 1)])
    meetings = []
    async for doc in cursor:
        # Get action items count
        action_count = await db["meeting_action_items"].count_documents({"meeting_id": str(doc["_id"])})
        done_count = await db["meeting_action_items"].count_documents({"meeting_id": str(doc["_id"]), "status": "done"})
        serialized = serialize_doc(doc)
        serialized["action_items_count"] = action_count
        serialized["action_items_done"] = done_count
        meetings.append(serialized)
    return meetings


@app.get("/api/meetings/today")
async def get_today_meetings():
    today = datetime.utcnow().strftime("%Y-%m-%d")
    cursor = db["meetings"].find({"date": today}).sort("start_time", 1)
    meetings = []
    async for doc in cursor:
        meetings.append(serialize_doc(doc))
    return meetings


@app.get("/api/meetings/upcoming")
async def get_upcoming_meetings(days: int = 7):
    today = datetime.utcnow().strftime("%Y-%m-%d")
    end = (datetime.utcnow() + timedelta(days=days)).strftime("%Y-%m-%d")
    cursor = db["meetings"].find({
        "date": {"$gte": today, "$lte": end},
        "status": {"$in": ["scheduled", "in_progress"]}
    }).sort([("date", 1), ("start_time", 1)])
    meetings = []
    async for doc in cursor:
        meetings.append(serialize_doc(doc))
    return meetings


@app.get("/api/meetings/range")
async def get_meetings_range(start: str, end: str):
    cursor = db["meetings"].find({
        "date": {"$gte": start, "$lte": end}
    }).sort([("date", 1), ("start_time", 1)])
    meetings = []
    async for doc in cursor:
        meetings.append(serialize_doc(doc))
    return meetings


@app.get("/api/meetings/reminders")
async def get_meeting_reminders(window_minutes: int = 30):
    """Get meetings starting within the next N minutes that haven't been reminded."""
    now = datetime.utcnow()
    today = now.strftime("%Y-%m-%d")
    current_time = now.strftime("%H:%M")
    future_time = (now + timedelta(minutes=window_minutes)).strftime("%H:%M")
    
    cursor = db["meetings"].find({
        "date": today,
        "start_time": {"$gte": current_time, "$lte": future_time},
        "status": "scheduled",
        "reminder_sent": {"$ne": True}
    })
    meetings = []
    async for doc in cursor:
        meetings.append(serialize_doc(doc))
    return meetings


@app.post("/api/meetings/reminders/{meeting_id}/ack")
async def acknowledge_reminder(meeting_id: str):
    """Mark a meeting reminder as sent/acknowledged."""
    await db["meetings"].update_one(
        {"_id": ObjectId(meeting_id)},
        {"$set": {"reminder_sent": True}}
    )
    return {"status": "ok"}


@app.get("/api/meetings/{meeting_id}")
async def get_meeting(meeting_id: str):
    doc = await db["meetings"].find_one({"_id": ObjectId(meeting_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Meeting not found")
    serialized = serialize_doc(doc)
    # Get action items
    action_cursor = db["meeting_action_items"].find({"meeting_id": meeting_id}).sort("created_at", 1)
    action_items = []
    async for item in action_cursor:
        action_items.append(serialize_doc(item))
    serialized["action_items"] = action_items
    return serialized


@app.put("/api/meetings/{meeting_id}")
async def update_meeting(meeting_id: str, update: MeetingUpdate):
    update_dict = {k: v for k, v in update.model_dump().items() if v is not None}
    if update_dict:
        update_dict["updated_at"] = datetime.utcnow()
        await db["meetings"].update_one({"_id": ObjectId(meeting_id)}, {"$set": update_dict})
    doc = await db["meetings"].find_one({"_id": ObjectId(meeting_id)})
    return serialize_doc(doc)


@app.delete("/api/meetings/{meeting_id}")
async def delete_meeting(meeting_id: str):
    await db["meetings"].delete_one({"_id": ObjectId(meeting_id)})
    await db["meeting_action_items"].delete_many({"meeting_id": meeting_id})
    return {"status": "deleted"}


# ================= MEETING MINUTES + AI =================

@app.post("/api/meetings/{meeting_id}/minutes")
async def save_meeting_minutes(meeting_id: str, minutes: MeetingMinutesCreate):
    """Save raw meeting notes."""
    await db["meetings"].update_one(
        {"_id": ObjectId(meeting_id)},
        {"$set": {"minutes": minutes.raw_notes, "minutes_updated_at": datetime.utcnow()}}
    )
    return {"status": "ok", "meeting_id": meeting_id}


@app.post("/api/meetings/{meeting_id}/minutes/summarize")
async def summarize_meeting_minutes(meeting_id: str):
    """Use AI to summarize raw meeting notes into structured minutes."""
    from ai_service import summarize_meeting_notes
    
    meeting = await db["meetings"].find_one({"_id": ObjectId(meeting_id)})
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    raw_notes = meeting.get("minutes", "")
    if not raw_notes:
        raise HTTPException(status_code=400, detail="No meeting notes to summarize")
    
    meeting_context = {
        "title": meeting.get("title", ""),
        "date": meeting.get("date", ""),
        "attendees": meeting.get("attendees", []),
        "agenda": meeting.get("agenda", ""),
    }
    
    summary = await summarize_meeting_notes(raw_notes, meeting_context)
    
    # Save AI summary
    await db["meetings"].update_one(
        {"_id": ObjectId(meeting_id)},
        {"$set": {"ai_summary": summary, "status": "completed", "summary_generated_at": datetime.utcnow()}}
    )
    
    # Auto-create action items from AI summary
    ai_action_items = summary.get("action_items", [])
    for item in ai_action_items:
        action_doc = {
            "meeting_id": meeting_id,
            "title": item.get("title", item.get("action", "")),
            "assignee": item.get("assignee", item.get("owner", "")),
            "due_date": item.get("due_date", None),
            "priority": item.get("priority", "medium"),
            "status": "pending",
            "source": "ai",
            "created_at": datetime.utcnow()
        }
        await db["meeting_action_items"].insert_one(action_doc)
    
    return {"summary": summary, "action_items_created": len(ai_action_items)}


# ================= MEETING ACTION ITEMS =================

@app.post("/api/meetings/{meeting_id}/action-items")
async def create_action_item(meeting_id: str, item: MeetingActionItemCreate):
    doc = item.model_dump()
    doc["meeting_id"] = meeting_id
    doc["status"] = "pending"
    doc["source"] = "manual"
    doc["created_at"] = datetime.utcnow()
    result = await db["meeting_action_items"].insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return serialize_doc(doc)


@app.get("/api/meetings/{meeting_id}/action-items")
async def get_action_items(meeting_id: str):
    cursor = db["meeting_action_items"].find({"meeting_id": meeting_id}).sort("created_at", 1)
    items = []
    async for doc in cursor:
        items.append(serialize_doc(doc))
    return items


@app.put("/api/meetings/{meeting_id}/action-items/{item_id}")
async def update_action_item(meeting_id: str, item_id: str, update: MeetingActionItemUpdate):
    update_dict = {k: v for k, v in update.model_dump().items() if v is not None}
    if update_dict:
        await db["meeting_action_items"].update_one(
            {"_id": ObjectId(item_id), "meeting_id": meeting_id},
            {"$set": update_dict}
        )
    doc = await db["meeting_action_items"].find_one({"_id": ObjectId(item_id)})
    return serialize_doc(doc)


@app.delete("/api/meetings/{meeting_id}/action-items/{item_id}")
async def delete_action_item(meeting_id: str, item_id: str):
    await db["meeting_action_items"].delete_one({"_id": ObjectId(item_id), "meeting_id": meeting_id})
    return {"status": "deleted"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
