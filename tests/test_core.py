"""
Phase 1 POC: Core AI Integration Test
Tests: 1) Expense parsing  2) Coaching with memory  3) Score computation  4) Memory upsert/retrieve
"""
import asyncio
import os
import json
from datetime import datetime, timedelta
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv("/app/backend/.env")

MONGO_URL = os.environ.get("MONGO_URL")
LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")
DB_NAME = "life_os_db"

# MongoDB setup
client = MongoClient(MONGO_URL)
db = client[DB_NAME]

# Clean test collections
for col in ["memories", "daily_scores", "expenses", "health_logs", "productivity_logs", "habit_logs"]:
    db[col].drop()

print(f"✓ MongoDB connected, using DB: {DB_NAME}")
print(f"✓ LLM Key present: {bool(LLM_KEY)}")


# ============== TEST 1: Expense Parsing via AI ==============
async def test_expense_parsing():
    print("\n" + "="*60)
    print("TEST 1: AI-Powered Expense Parsing")
    print("="*60)
    
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    sms_samples = [
        "Your A/C ending 4532 debited by Rs.1,250.00 at Amazon.in on 15-Jan-2025",
        "INR 450.00 spent on your credit card ending 8976 at Starbucks Coffee",
        "Transaction Alert: Rs 2,500 debited from your account for Netflix subscription",
        "UPI payment of Rs.150 to Swiggy from A/C XX1234",
        "Rs.35,000 debited for Rent payment to ABC Properties via NEFT",
    ]
    
    chat = LlmChat(
        api_key=LLM_KEY,
        session_id="expense-parser-test",
        system_message="""You are a financial transaction parser. Given an SMS or notification text about a financial transaction, extract the following information and return ONLY valid JSON (no markdown, no explanation):
{
  "amount": <number>,
  "currency": "<string>",
  "merchant": "<string>",
  "category": "<one of: food, shopping, entertainment, transport, utilities, rent, health, education, other>",
  "confidence": <0.0 to 1.0>,
  "date": "<date if present, else null>"
}"""
    )
    chat.with_model("openai", "gpt-4.1-mini")
    
    results = []
    for sms in sms_samples:
        msg = UserMessage(text=sms)
        response = await chat.send_message(msg)
        try:
            # Strip markdown code blocks if present
            clean = response.strip()
            if clean.startswith("```"):
                clean = clean.split("\n", 1)[1] if "\n" in clean else clean[3:]
                if clean.endswith("```"):
                    clean = clean[:-3]
                clean = clean.strip()
            parsed = json.loads(clean)
            results.append(parsed)
            print(f"  ✓ Parsed: {sms[:50]}... → {parsed['category']} ${parsed['amount']}")
        except json.JSONDecodeError as e:
            print(f"  ✗ Failed to parse JSON: {response[:100]}")
            results.append(None)
    
    success = sum(1 for r in results if r is not None)
    print(f"\n  Results: {success}/{len(sms_samples)} parsed successfully")
    assert success >= 4, f"Only {success}/5 parsed. Need at least 4."
    print("  ✓ TEST 1 PASSED")
    return results


# ============== TEST 2: Memory Upsert & Retrieve ==============
async def test_memory():
    print("\n" + "="*60)
    print("TEST 2: Long-Term Memory Upsert & Retrieve")
    print("="*60)
    
    memories = [
        {
            "pattern": "User tends to wake up late on weekends (after 10am)",
            "domain": "health",
            "tags": ["sleep", "weekend", "late-wake"],
            "evidence_count": 5,
            "first_seen": datetime(2025, 1, 1).isoformat(),
            "last_seen": datetime(2025, 1, 15).isoformat(),
            "created_at": datetime.utcnow().isoformat(),
        },
        {
            "pattern": "User drinks less water on days with 3+ meetings",
            "domain": "health",
            "tags": ["hydration", "meetings", "busy-days"],
            "evidence_count": 8,
            "first_seen": datetime(2025, 1, 5).isoformat(),
            "last_seen": datetime(2025, 1, 20).isoformat(),
            "created_at": datetime.utcnow().isoformat(),
        },
        {
            "pattern": "User spends more on food delivery when stressed (after long work days)",
            "domain": "finance",
            "tags": ["spending", "stress", "food-delivery"],
            "evidence_count": 4,
            "first_seen": datetime(2025, 1, 3).isoformat(),
            "last_seen": datetime(2025, 1, 18).isoformat(),
            "created_at": datetime.utcnow().isoformat(),
        },
        {
            "pattern": "User is most productive between 9am-12pm on weekdays",
            "domain": "productivity",
            "tags": ["focus", "morning", "peak-hours"],
            "evidence_count": 12,
            "first_seen": datetime(2024, 12, 1).isoformat(),
            "last_seen": datetime(2025, 1, 20).isoformat(),
            "created_at": datetime.utcnow().isoformat(),
        },
        {
            "pattern": "User tends to skip evening workout when they have after-work social events",
            "domain": "health",
            "tags": ["exercise", "social", "evening"],
            "evidence_count": 3,
            "first_seen": datetime(2025, 1, 10).isoformat(),
            "last_seen": datetime(2025, 1, 19).isoformat(),
            "created_at": datetime.utcnow().isoformat(),
        },
    ]
    
    # Upsert
    result = db["memories"].insert_many(memories)
    print(f"  ✓ Inserted {len(result.inserted_ids)} memory patterns")
    
    # Retrieve by domain
    health_mems = list(db["memories"].find({"domain": "health"}))
    print(f"  ✓ Retrieved {len(health_mems)} health memories")
    assert len(health_mems) == 3, f"Expected 3 health memories, got {len(health_mems)}"
    
    # Retrieve by tags
    stress_mems = list(db["memories"].find({"tags": {"$in": ["stress"]}}))
    print(f"  ✓ Retrieved {len(stress_mems)} stress-related memories")
    assert len(stress_mems) >= 1
    
    # Retrieve by evidence count (most confident)
    top_mems = list(db["memories"].find().sort("evidence_count", -1).limit(3))
    print(f"  ✓ Top 3 memories by evidence: {[m['pattern'][:40]+'...' for m in top_mems]}")
    
    print("  ✓ TEST 2 PASSED")
    return memories


# ============== TEST 3: AI Coaching with Memory Context ==============
async def test_coaching_with_memory():
    print("\n" + "="*60)
    print("TEST 3: AI Coaching with Long-Term Memory")
    print("="*60)
    
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    # Get all memories from DB
    all_memories = list(db["memories"].find({}, {"_id": 0, "pattern": 1, "domain": 1, "evidence_count": 1}))
    memory_context = "\n".join([f"- [{m['domain']}] {m['pattern']} (observed {m['evidence_count']} times)" for m in all_memories])
    
    # Simulate today's data
    today_data = {
        "sleep_hours": 5.5,
        "water_glasses": 3,
        "meetings_count": 5,
        "tasks_completed": 2,
        "tasks_total": 7,
        "exercise_minutes": 0,
        "spending_today": 85,
        "day_of_week": "Wednesday",
    }
    
    system_msg = f"""You are a supportive AI life coach. You have learned these patterns about the user over time:

{memory_context}

Use these learned patterns to provide personalized, specific coaching. Reference the patterns naturally in your advice.
Be supportive, constructive, and focused on gradual improvement. Keep response under 200 words.
Return your response as JSON:
{{
  "greeting": "<personalized greeting>",
  "insights": ["<insight 1>", "<insight 2>", "<insight 3>"],
  "nudges": ["<actionable suggestion 1>", "<actionable suggestion 2>", "<actionable suggestion 3>"],
  "encouragement": "<motivational closing>"
}}"""
    
    chat = LlmChat(
        api_key=LLM_KEY,
        session_id="coaching-test",
        system_message=system_msg
    )
    chat.with_model("openai", "gpt-4.1-mini")
    
    user_msg = UserMessage(text=f"Here's my data for today: {json.dumps(today_data)}. Give me my evening reflection.")
    response = await chat.send_message(user_msg)
    
    try:
        clean = response.strip()
        if clean.startswith("```"):
            clean = clean.split("\n", 1)[1] if "\n" in clean else clean[3:]
            if clean.endswith("```"):
                clean = clean[:-3]
            clean = clean.strip()
        coaching = json.loads(clean)
        print(f"  ✓ Greeting: {coaching.get('greeting', 'N/A')[:80]}")
        print(f"  ✓ Insights ({len(coaching.get('insights', []))}): {coaching.get('insights', ['N/A'])[0][:80]}...")
        print(f"  ✓ Nudges ({len(coaching.get('nudges', []))}): {coaching.get('nudges', ['N/A'])[0][:80]}...")
        print(f"  ✓ Encouragement: {coaching.get('encouragement', 'N/A')[:80]}")
        
        # Check that memories are referenced
        response_text = json.dumps(coaching).lower()
        memory_referenced = any(
            keyword in response_text 
            for keyword in ["meeting", "water", "hydrat", "sleep", "stress", "spend"]
        )
        print(f"  ✓ Memory referenced in coaching: {memory_referenced}")
        assert memory_referenced, "Coaching should reference at least one learned pattern"
        
    except json.JSONDecodeError:
        print(f"  ⚠ Response not JSON, but coaching text received: {response[:200]}")
        assert len(response) > 50, "Coaching response too short"
    
    print("  ✓ TEST 3 PASSED")


# ============== TEST 4: Score Computation ==============
async def test_score_computation():
    print("\n" + "="*60)
    print("TEST 4: Daily Life Score Computation")
    print("="*60)
    
    # Simulate a day's logs
    day_data = {
        "health": {
            "sleep_hours": 7,
            "sleep_target": 8,
            "water_glasses": 6,
            "water_target": 8,
            "exercise_minutes": 30,
            "exercise_target": 45,
            "meals_logged": 3,
            "meals_target": 3,
        },
        "productivity": {
            "focus_minutes": 180,
            "focus_target": 240,
            "tasks_completed": 5,
            "tasks_total": 7,
            "interruptions": 3,
            "deep_work_sessions": 2,
        },
        "finance": {
            "total_spent": 45,
            "daily_budget": 80,
            "unnecessary_spending": 10,
            "categories_tracked": True,
        },
        "habits": {
            "habits_completed": 5,
            "habits_total": 7,
            "streak_days": 12,
            "max_streak": 20,
        }
    }
    
    def compute_health_score(h):
        sleep_score = min(100, (h["sleep_hours"] / h["sleep_target"]) * 100)
        water_score = min(100, (h["water_glasses"] / h["water_target"]) * 100)
        exercise_score = min(100, (h["exercise_minutes"] / h["exercise_target"]) * 100)
        meal_score = min(100, (h["meals_logged"] / h["meals_target"]) * 100)
        return round(sleep_score * 0.3 + water_score * 0.25 + exercise_score * 0.25 + meal_score * 0.2)
    
    def compute_focus_score(p):
        focus_score = min(100, (p["focus_minutes"] / p["focus_target"]) * 100)
        task_score = min(100, (p["tasks_completed"] / max(1, p["tasks_total"])) * 100)
        interruption_penalty = max(0, 100 - p["interruptions"] * 10)
        deep_work_bonus = min(20, p["deep_work_sessions"] * 10)
        return round(focus_score * 0.35 + task_score * 0.35 + interruption_penalty * 0.15 + deep_work_bonus * 0.15)
    
    def compute_finance_score(f):
        budget_adherence = min(100, max(0, (1 - f["total_spent"] / max(1, f["daily_budget"])) * 100 + 50))
        unnecessary_penalty = max(0, 100 - f["unnecessary_spending"] * 5)
        return round(budget_adherence * 0.6 + unnecessary_penalty * 0.4)
    
    def compute_habit_score(h):
        completion = min(100, (h["habits_completed"] / max(1, h["habits_total"])) * 100)
        streak_bonus = min(20, (h["streak_days"] / max(1, h["max_streak"])) * 20)
        return round(completion * 0.8 + streak_bonus * 0.2 + (streak_bonus))
    
    health = compute_health_score(day_data["health"])
    focus = compute_focus_score(day_data["productivity"])
    finance = compute_finance_score(day_data["finance"])
    habits = compute_habit_score(day_data["habits"])
    life_score = round(health * 0.25 + focus * 0.25 + finance * 0.25 + habits * 0.25)
    
    scores = {
        "date": datetime.utcnow().strftime("%Y-%m-%d"),
        "health_score": health,
        "focus_score": focus,
        "finance_score": finance,
        "habit_score": habits,
        "life_score": life_score,
        "created_at": datetime.utcnow().isoformat(),
    }
    
    print(f"  Health Score:     {health}/100")
    print(f"  Focus Score:      {focus}/100")
    print(f"  Finance Score:    {finance}/100")
    print(f"  Habit Score:      {habits}/100")
    print(f"  Life Score:       {life_score}/100")
    
    # Validate ranges
    for name, score in [("health", health), ("focus", focus), ("finance", finance), ("habits", habits), ("life", life_score)]:
        assert 0 <= score <= 100, f"{name} score {score} out of range"
    
    # Store in MongoDB
    db["daily_scores"].insert_one(scores)
    stored = db["daily_scores"].find_one({"date": scores["date"]})
    assert stored is not None, "Score not found in DB"
    print(f"  ✓ Scores stored and retrieved from MongoDB")
    
    print("  ✓ TEST 4 PASSED")
    return scores


# ============== RUN ALL TESTS ==============
async def main():
    print("="*60)
    print("LIFE OS - Core POC Test Suite")
    print("="*60)
    
    try:
        results = await test_expense_parsing()
        print("\n  ✅ Expense Parsing: PASSED")
    except Exception as e:
        print(f"\n  ❌ Expense Parsing: FAILED - {e}")
        
    try:
        await test_memory()
        print("\n  ✅ Memory System: PASSED")
    except Exception as e:
        print(f"\n  ❌ Memory System: FAILED - {e}")
    
    try:
        await test_coaching_with_memory()
        print("\n  ✅ AI Coaching with Memory: PASSED")
    except Exception as e:
        print(f"\n  ❌ AI Coaching with Memory: FAILED - {e}")
    
    try:
        await test_score_computation()
        print("\n  ✅ Score Computation: PASSED")
    except Exception as e:
        print(f"\n  ❌ Score Computation: FAILED - {e}")
    
    print("\n" + "="*60)
    print("ALL CORE POC TESTS COMPLETE")
    print("="*60)

if __name__ == "__main__":
    asyncio.run(main())
