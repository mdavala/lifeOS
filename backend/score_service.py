from datetime import datetime


def compute_health_score(health_data: dict) -> int:
    """Compute health score (0-100) from health logs."""
    sleep_hours = health_data.get("sleep_hours", 0)
    sleep_target = health_data.get("sleep_target", 8)
    water_glasses = health_data.get("water_glasses", 0)
    water_target = health_data.get("water_target", 8)
    exercise_minutes = health_data.get("exercise_minutes", 0)
    exercise_target = health_data.get("exercise_target", 45)
    meals_logged = health_data.get("meals_logged", 0)
    meals_target = health_data.get("meals_target", 3)

    sleep_score = min(100, (sleep_hours / max(1, sleep_target)) * 100)
    water_score = min(100, (water_glasses / max(1, water_target)) * 100)
    exercise_score = min(100, (exercise_minutes / max(1, exercise_target)) * 100)
    meal_score = min(100, (meals_logged / max(1, meals_target)) * 100)

    return round(sleep_score * 0.3 + water_score * 0.25 + exercise_score * 0.25 + meal_score * 0.2)


def compute_focus_score(productivity_data: dict) -> int:
    """Compute focus/productivity score (0-100)."""
    focus_minutes = productivity_data.get("focus_minutes", 0)
    focus_target = productivity_data.get("focus_target", 240)
    tasks_completed = productivity_data.get("tasks_completed", 0)
    tasks_total = productivity_data.get("tasks_total", 1)
    interruptions = productivity_data.get("interruptions", 0)
    deep_work_sessions = productivity_data.get("deep_work_sessions", 0)

    focus_score = min(100, (focus_minutes / max(1, focus_target)) * 100)
    task_score = min(100, (tasks_completed / max(1, tasks_total)) * 100)
    interruption_penalty = max(0, 100 - interruptions * 10)
    deep_work_bonus = min(20, deep_work_sessions * 10)

    return round(focus_score * 0.35 + task_score * 0.35 + interruption_penalty * 0.15 + deep_work_bonus * 0.15)


def compute_finance_score(finance_data: dict) -> int:
    """Compute financial discipline score (0-100)."""
    total_spent = finance_data.get("total_spent", 0)
    daily_budget = finance_data.get("daily_budget", 100)
    unnecessary_spending = finance_data.get("unnecessary_spending", 0)

    if daily_budget <= 0:
        budget_adherence = 50
    else:
        ratio = total_spent / daily_budget
        if ratio <= 0.5:
            budget_adherence = 100
        elif ratio <= 1.0:
            budget_adherence = max(0, 100 - (ratio - 0.5) * 100)
        else:
            budget_adherence = max(0, 50 - (ratio - 1.0) * 50)

    unnecessary_penalty = max(0, 100 - unnecessary_spending * 5)
    return round(budget_adherence * 0.6 + unnecessary_penalty * 0.4)


def compute_habit_score(habit_data: dict) -> int:
    """Compute habit consistency score (0-100)."""
    habits_completed = habit_data.get("habits_completed", 0)
    habits_total = habit_data.get("habits_total", 1)
    streak_days = habit_data.get("streak_days", 0)
    max_streak = habit_data.get("max_streak", 30)

    completion = min(100, (habits_completed / max(1, habits_total)) * 100)
    streak_bonus = min(20, (streak_days / max(1, max_streak)) * 20)

    return min(100, round(completion * 0.8 + streak_bonus * 0.2 + streak_bonus))


def compute_life_score(health: int, focus: int, finance: int, habits: int) -> int:
    """Compute composite life score."""
    return round(health * 0.25 + focus * 0.25 + finance * 0.25 + habits * 0.25)


def compute_all_scores(health_data: dict, productivity_data: dict, finance_data: dict, habit_data: dict) -> dict:
    """Compute all scores and return as dict."""
    health = compute_health_score(health_data)
    focus = compute_focus_score(productivity_data)
    finance = compute_finance_score(finance_data)
    habits = compute_habit_score(habit_data)
    life = compute_life_score(health, focus, finance, habits)

    return {
        "health_score": health,
        "focus_score": focus,
        "finance_score": finance,
        "habit_score": habits,
        "life_score": life,
        "computed_at": datetime.utcnow().isoformat()
    }
