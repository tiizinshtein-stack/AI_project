import json
from typing import Literal

from pydantic import BaseModel
from uuid import uuid4            # מזהה אקראי לכל workflow


from tracker import Tracker
import config
from navigation import client     # אותו לקוח OpenAI, עם אותן הגדרות
import csharp_client          # הכלים שקוראים לשרת C#

RECENT_GAMES = 5              # כמה משחקים אחרונים נכנסים לחישוב המגמה


def _average(numbers):
    """ממוצע, מעוגל לספרה אחת אחרי הנקודה."""
    return round(sum(numbers) / len(numbers), 1)


def node_fetch_wins(state):
    """Node 1: שולף את הניצחונות של המשתמשת. state הוא מילון שעובר בין ה-Nodes."""
    wins = csharp_client.get_my_wins(state["token"])   # הטוקן מזהה של מי הנתונים
    state["wins"] = wins

    tracker = state.get("tracker")        # בבדיקות אפשר להריץ בלי tracker
    if tracker:
        tracker.add_tool_call("get_my_wins")

    if not wins:                          # אין נתונים: מסיימים כאן עם הצעה לשחק
        state["result"] = {
            "reply": "עדיין אין לך ניצחונות. בואי נשחק משחק ראשון!",
            "status": "done",
            "actions": [{"type": "navigate", "route": "/memory-game/setup"}],
            "workflowId": None,
            "goal": None,
        }
    return state


def node_compute_stats(state):
    """Node 2: חישוב בקוד, בלי AI. לכל משחק ורמה בנפרד."""
    groups = {}                                   # (gameId, level) -> רשימת ניצחונות
    for win in state["wins"]:
        key = (win["gameId"], win["level"])
        groups.setdefault(key, []).append(win)    # יוצר רשימה ריקה אם אין, ומוסיף

    stats = []
    for (game_id, level), wins in sorted(groups.items()):
        # מהישן לחדש. תאריך בפורמט ISO אפשר למיין כטקסט
        wins = sorted(wins, key=lambda w: w["playedAt"])
        points = [w["points"] for w in wins]

        recent = points[-RECENT_GAMES:]           # 5 האחרונים
        previous = points[:-RECENT_GAMES]         # כל מה שלפניהם

        stats.append({
            "gameId": game_id,
            "level": level,
            "games": len(wins),
            "averagePoints": _average(points),
            "bestPoints": max(points),
            "averageTime": _average([w["timeTaken"] for w in wins]),
            # מגמה: חיובי = שיפור. \u200FNone = אין מספיק משחקים להשוואה
            "trend": round(_average(recent) - _average(previous), 1) if previous else None,
        })

    state["stats"] = stats
    return state

PAIRS_BY_LEVEL = {1: 6, 2: 12, 3: 20}     # כמו LEVELS ב-Angular
MAX_POINTS_PER_PAIR = 15                  # כמו POINTS_BY_THIRD.firstThird


class GoalSuggestion(BaseModel):
    """המבנה שהמודל חייב להחזיר."""
    gameId: int
    level: Literal[1, 2, 3]
    targetPoints: int
    text: str


SUMMARY_PROMPT = """זהו פרויקט לימודי בפיתוח תוכנה. את רכיב המשוב באתר משחקי זיכרון.
קיבלת סטטיסטיקה של המשתמשת לפי משחק ורמה (gameId 1 הוא משחק הזיכרון).
כתבי סיכום של 2-3 משפטים בעברית, מעודד ומדויק. השתמשי רק במספרים שקיבלת, בלי להמציא.
trend חיובי הוא שיפור. trend שהוא null פירושו שאין מספיק משחקים להשוואה.
אל תכתבי שמות טכניים כמו gameId או trend. כתבי "משחק הזיכרון"."""

GOAL_PROMPT = """זהו פרויקט לימודי בפיתוח תוכנה. את רכיב היעדים באתר משחקי זיכרון.
הציעי יעד ניקוד אחד שאפשר להשיג, לפי הסטטיסטיקה. בחרי gameId ו-level שמופיעים בה.
הניקוד המקסימלי: 90 ברמה 1, 180 ברמה 2, 300 ברמה 3.
אם יש feedback, התאימי את היעד אליו ביחס ל-previousGoal. אם יש fix, תקני את הבעיה שכתובה בו.
בשדה text כתבי את היעד עצמו, בלי לפתוח במילה "יעד".

החזירי אובייקט עם ארבעת השדות האלה בדיוק:
{"gameId": 1, "level": 1, "targetPoints": 60, "text": "משפט קצר בעברית שמתאר את היעד"}"""


def node_summarize(state):
    """Node 3: המודל מנסח סיכום. נשלחת רק הסטטיסטיקה, לא כל הרשומות."""
    response = client.responses.create(
        model=config.OPENAI_MODEL,
        instructions=SUMMARY_PROMPT,
        input=json.dumps(state["stats"], ensure_ascii=False),   # מילון -> טקסט JSON
    )
    if state.get("tracker"):
        state["tracker"].add_response(response)
    state["summary"] = response.output_text.strip()
    return state


def _goal_problem(goal, stats):
    """בדיקת היעד בקוד. מחזירה תיאור של הבעיה, או None אם תקין."""
    if (goal.gameId, goal.level) not in {(s["gameId"], s["level"]) for s in stats}:
        return "gameId ו-level חייבים להופיע בסטטיסטיקה"
    max_points = PAIRS_BY_LEVEL[goal.level] * MAX_POINTS_PER_PAIR
    if not 0 < goal.targetPoints <= max_points:
        return f"targetPoints חייב להיות בין 1 ל-{max_points}"
    if not 0 < len(goal.text) <= 200:          # אותה מגבלה כמו בשרת C#
        return "text חייב להיות עד 200 תווים"
    return None


def node_suggest_goal(state, feedback=None):
    """Node 4: המודל מציע יעד, והקוד בודק אותו."""
    request = {"stats": state["stats"]}
    if feedback:                                  # "יעד אחר" עם משוב
        request["previousGoal"] = state.get("goal")
        request["feedback"] = feedback

    problem = None
    for attempt in range(2):                      # ניסיון אחד ועוד ניסיון חוזר
        if problem:
            request["fix"] = problem              # מסבירים למודל מה לתקן
        try:
            response = client.responses.parse(
                model=config.OPENAI_MODEL,
                instructions=GOAL_PROMPT,
                input=json.dumps(request, ensure_ascii=False),
                text_format=GoalSuggestion,
            )
        except ValueError:                        # המבנה שחזר לא תקין
            problem = "המבנה שהוחזר לא תקין"
            continue
        if state.get("tracker"):
            state["tracker"].add_response(response)
        goal = response.output_parsed
        problem = "לא הוחזר יעד" if goal is None else _goal_problem(goal, state["stats"])
        if problem is None:
            state["goal"] = goal.model_dump()
            return state

    raise ValueError(f"no valid goal: {problem}")


PENDING = {}          # workflow_id -> המצב שמחכה לאישור. נשמר בזיכרון בלבד
MAX_ROUNDS = 3        # כמה פעמים אפשר לבקש "יעד אחר"


def _response(reply, status="done", actions=None, workflow_id=None, goal=None):
    """תשובה לפי החוזה המשותף."""
    return {"reply": reply, "status": status, "actions": actions or [],
            "workflowId": workflow_id, "goal": goal}


def node_human_approval(state):
    """Node 5: נקודת העצירה. שומרים את המצב ומבקשים אישור."""
    workflow_id = state["workflow_id"]
    # שומרים רק מה שצריך להמשך. הטוקן לא נשמר, הוא יגיע שוב בבקשה הבאה
    PENDING[workflow_id] = {
        "user_id": state["user_id"],
        "stats": state["stats"],
        "summary": state["summary"],
        "goal": state["goal"],
        "rounds": state["rounds"],
    }
    state["result"] = _response(
        f"{state['summary']}\n\nהיעד שאני מציעה: {state['goal']['text']}\nלאשר?",
        "needs_confirmation", workflow_id=workflow_id, goal=state["goal"])
    return state


def node_save_goal(state):
    """Node 6: פעולת הכתיבה היחידה. רצה רק אחרי אישור."""
    csharp_client.save_goal(state["token"], state["goal"])
    if state.get("tracker"):
        state["tracker"].add_tool_call("save_goal")
    state["result"] = _response("מצוין! היעד נשמר.", actions=[
        {"type": "navigate", "route": "/my-records"},
        {"type": "highlight", "elementId": "my-goals"},
    ])
    return state


def start_coach(message, user_id, token, trace_id):
    """החלק הראשון של הגרף, עד העצירה לאישור."""
    tracker = Tracker("coach_start", user_id, trace_id)
    workflow_id = str(uuid4())
    state = {"workflow_id": workflow_id, "user_id": user_id, "token": token,
             "rounds": 0, "tracker": tracker}
    extra = {"workflowId": workflow_id}
    node = None
    try:
        # ה-Nodes רצים לפי הסדר, וכל אחד נמדד בנפרד
        for node in (node_fetch_wins, node_compute_stats, node_summarize,
                     node_suggest_goal, node_human_approval):
            with tracker.step(node.__name__):     # __name__ = שם הפונקציה
                node(state)
            if node is node_fetch_wins:
                extra["wins"] = len(state["wins"])
                if not state["wins"]:             # אין ניצחונות: עוצרים כאן
                    break
        tracker.save("ok", extra={**extra, "stoppedAt": node.__name__})
        return state["result"]
    except Exception as e:
        tracker.save("error", extra={**extra, "stoppedAt": node.__name__}, error=e)
        return _response("לא הצלחתי להכין את הסיכום. אפשר לנסות שוב.", "error")


def resume_coach(workflow_id, approved, feedback, user_id, token, trace_id):
    """ההמשך, אחרי שהמשתמשת ענתה בכרטיס האישור."""
    tracker = Tracker("coach_resume", user_id, trace_id)
    extra = {"workflowId": workflow_id, "approved": approved}

    saved = PENDING.get(workflow_id)
    # לא קיים, או של משתמשת אחרת: אותה תשובה, כדי לא לגלות מה קיים
    if saved is None or saved["user_id"] != user_id:
        tracker.save("error", extra=extra, error="unknown workflow")
        return _response("לא מצאתי יעד שמחכה לאישור. אפשר לבקש סיכום חדש.", "error")

    state = {**saved, "workflow_id": workflow_id, "token": token, "tracker": tracker}
    node = "node_human_approval"
    try:
        if approved:
            node = "node_save_goal"
            with tracker.step(node):
                node_save_goal(state)
            del PENDING[workflow_id]          # מוחקים רק אחרי שהשמירה הצליחה
        elif not feedback:                    # ביטול
            del PENDING[workflow_id]
            state["result"] = _response("בסדר, לא שמרתי את היעד.", "cancelled")
        elif saved["rounds"] >= MAX_ROUNDS:
            state["result"] = _response(
                "הצעתי כבר כמה יעדים. אפשר לאשר את האחרון או לבטל.",
                "needs_confirmation", workflow_id=workflow_id, goal=saved["goal"])
        else:                                 # "יעד אחר" עם משוב
            state["rounds"] += 1
            node = "node_suggest_goal"
            with tracker.step(node):
                node_suggest_goal(state, feedback)
            node = "node_human_approval"
            with tracker.step(node):
                node_human_approval(state)
        tracker.save("ok", extra={**extra, "stoppedAt": node})
        return state["result"]
    except Exception as e:
        tracker.save("error", extra={**extra, "stoppedAt": node}, error=e)
        return _response("משהו השתבש. אפשר לנסות שוב.", "error")