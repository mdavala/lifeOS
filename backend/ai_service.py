import json
import os
import uuid
from emergentintegrations.llm.chat import LlmChat, UserMessage
from dotenv import load_dotenv

load_dotenv()
LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")


async def parse_expense_sms(sms_text: str) -> dict:
    """Parse an SMS/notification text into structured expense data."""
    chat = LlmChat(
        api_key=LLM_KEY,
        session_id=f"expense-parser-{uuid.uuid4().hex[:8]}",
        system_message="""You are a financial transaction parser. Given an SMS or notification text about a financial transaction, extract the following information and return ONLY valid JSON (no markdown, no explanation):
{
  "amount": <number>,
  "currency": "<string like INR, USD, etc>",
  "merchant": "<string>",
  "category": "<one of: food, shopping, entertainment, transport, utilities, rent, health, education, subscriptions, other>",
  "confidence": <0.0 to 1.0>,
  "date": "<date string if present, else null>",
  "description": "<short description of the transaction>"
}"""
    )
    chat.with_model("openai", "gpt-4.1-mini")
    msg = UserMessage(text=sms_text)
    response = await chat.send_message(msg)
    clean = response.strip()
    if clean.startswith("```"):
        clean = clean.split("\n", 1)[1] if "\n" in clean else clean[3:]
        if clean.endswith("```"):
            clean = clean[:-3]
        clean = clean.strip()
    return json.loads(clean)


async def generate_daily_brief(brief_type: str, today_data: dict, memories: list, scores: dict) -> dict:
    """Generate a daily brief (morning/midday/evening) using AI."""
    memory_context = "\n".join([
        f"- [{m.get('domain', 'general')}] {m['pattern']} (observed {m.get('evidence_count', 1)} times)"
        for m in memories
    ]) if memories else "No behavioral patterns learned yet."

    score_context = ""
    if scores:
        score_context = f"""Current scores:
- Health: {scores.get('health_score', 'N/A')}/100
- Focus: {scores.get('focus_score', 'N/A')}/100
- Financial: {scores.get('finance_score', 'N/A')}/100
- Habits: {scores.get('habit_score', 'N/A')}/100
- Life Score: {scores.get('life_score', 'N/A')}/100"""

    brief_prompts = {
        "morning": """Generate a morning brief for the user. Include:
1. A personalized greeting based on their recent sleep and patterns
2. Today's top 3 priorities/suggestions
3. Health nudges (hydration, movement, meals)
4. Focus time recommendation
5. Any behavioral pattern warnings for today""",
        "midday": """Generate a midday check-in. Include:
1. A check-in greeting
2. Hydration reminder with specific amount
3. Focus and productivity status check
4. Movement/stretching suggestion
5. Quick motivation boost""",
        "evening": """Generate an evening reflection. Include:
1. Day summary and acknowledgment
2. Productivity assessment
3. Health assessment
4. Spending insights for today
5. Habit adherence review
6. Specific suggestions for tomorrow
7. Encouragement and motivation"""
    }

    system_msg = f"""You are a supportive AI life coach embedded in a Personal Operating System. You have learned these behavioral patterns about the user over time:

{memory_context}

{score_context}

Use these learned patterns naturally in your coaching. Be supportive, constructive, and focused on gradual improvement.
Return ONLY valid JSON (no markdown wrapping):
{{
  "greeting": "<personalized greeting>",
  "sections": [
    {{"title": "<section title>", "content": "<section content>", "type": "<insight|action|reminder|encouragement>"}}
  ],
  "nudges": ["<actionable suggestion 1>", "<actionable suggestion 2>", "<actionable suggestion 3>"],
  "mood": "<positive|neutral|needs_attention>"
}}"""

    chat = LlmChat(
        api_key=LLM_KEY,
        session_id=f"brief-{brief_type}-{uuid.uuid4().hex[:8]}",
        system_message=system_msg
    )
    chat.with_model("openai", "gpt-4.1-mini")

    prompt = brief_prompts.get(brief_type, brief_prompts["morning"])
    data_str = json.dumps(today_data, default=str) if today_data else "No data logged yet today."
    msg = UserMessage(text=f"{prompt}\n\nToday's data: {data_str}")
    response = await chat.send_message(msg)

    clean = response.strip()
    if clean.startswith("```"):
        clean = clean.split("\n", 1)[1] if "\n" in clean else clean[3:]
        if clean.endswith("```"):
            clean = clean[:-3]
        clean = clean.strip()
    try:
        return json.loads(clean)
    except json.JSONDecodeError:
        return {
            "greeting": "Here's your update",
            "sections": [{"title": "Summary", "content": clean[:500], "type": "insight"}],
            "nudges": ["Stay hydrated", "Take a short walk", "Review your goals"],
            "mood": "neutral"
        }


async def analyze_patterns(logs_summary: dict, existing_memories: list) -> list:
    """Use AI to detect new behavioral patterns from recent data."""
    existing_patterns = "\n".join([f"- {m['pattern']}" for m in existing_memories]) if existing_memories else "None yet."

    chat = LlmChat(
        api_key=LLM_KEY,
        session_id=f"pattern-detect-{uuid.uuid4().hex[:8]}",
        system_message=f"""You are a behavioral analyst. Analyze the user's recent activity data and detect behavioral patterns.

Existing known patterns:
{existing_patterns}

Return ONLY valid JSON (no markdown):
{{
  "new_patterns": [
    {{
      "pattern": "<description of the pattern>",
      "domain": "<health|productivity|finance|habits>",
      "tags": ["<tag1>", "<tag2>"],
      "confidence": <0.0 to 1.0>,
      "recommendation": "<what to do about it>"
    }}
  ],
  "updated_patterns": [
    {{
      "original_pattern": "<existing pattern text>",
      "update": "<what changed or new evidence>"
    }}
  ]
}}"""
    )
    chat.with_model("openai", "gpt-4.1-mini")

    msg = UserMessage(text=f"Recent activity summary: {json.dumps(logs_summary, default=str)}")
    response = await chat.send_message(msg)

    clean = response.strip()
    if clean.startswith("```"):
        clean = clean.split("\n", 1)[1] if "\n" in clean else clean[3:]
        if clean.endswith("```"):
            clean = clean[:-3]
        clean = clean.strip()
    try:
        return json.loads(clean)
    except json.JSONDecodeError:
        return {"new_patterns": [], "updated_patterns": []}



async def summarize_meeting_notes(raw_notes: str, meeting_context: dict) -> dict:
    """Use AI to summarize raw meeting notes into structured minutes."""
    context_str = ""
    if meeting_context.get("title"):
        context_str += f"Meeting: {meeting_context['title']}\n"
    if meeting_context.get("date"):
        context_str += f"Date: {meeting_context['date']}\n"
    if meeting_context.get("attendees"):
        context_str += f"Attendees: {', '.join(meeting_context['attendees'])}\n"
    if meeting_context.get("agenda"):
        context_str += f"Agenda: {meeting_context['agenda']}\n"

    chat = LlmChat(
        api_key=LLM_KEY,
        session_id=f"meeting-minutes-{uuid.uuid4().hex[:8]}",
        system_message=f"""You are a professional meeting minutes assistant. Given raw meeting notes, structure them into a clear, organized summary.

Meeting context:
{context_str}

Return ONLY valid JSON (no markdown wrapping):
{{
  "summary": "<2-3 sentence executive summary of the meeting>",
  "key_points": [
    "<key discussion point 1>",
    "<key discussion point 2>",
    "<key discussion point 3>"
  ],
  "decisions": [
    "<decision made 1>",
    "<decision made 2>"
  ],
  "action_items": [
    {{
      "title": "<what needs to be done>",
      "assignee": "<who is responsible, if mentioned>",
      "due_date": "<deadline if mentioned, else null>",
      "priority": "<high|medium|low>"
    }}
  ],
  "risks_blockers": [
    "<risk or blocker 1>"
  ],
  "next_steps": "<what happens next / when is the follow-up>"
}}"""
    )
    chat.with_model("openai", "gpt-4.1-mini")

    msg = UserMessage(text=f"Here are the raw meeting notes to summarize:\n\n{raw_notes}")
    response = await chat.send_message(msg)

    clean = response.strip()
    if clean.startswith("```"):
        clean = clean.split("\n", 1)[1] if "\n" in clean else clean[3:]
        if clean.endswith("```"):
            clean = clean[:-3]
        clean = clean.strip()
    try:
        return json.loads(clean)
    except json.JSONDecodeError:
        return {
            "summary": clean[:500],
            "key_points": [],
            "decisions": [],
            "action_items": [],
            "risks_blockers": [],
            "next_steps": ""
        }
