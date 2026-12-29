from typing import Literal          # טיפוס שמותרים בו רק ערכים מתוך רשימה סגורה
from openai import OpenAI
from pydantic import BaseModel      # מחלקת בסיס לסכמה שבודקת את הנתונים

import config
from tracker import Tracker, UsageLimiter

# ---- הרשימות הסגורות, לפי "סכמת הפעולות" שבמסמך ----
ActionType = Literal["navigate", "setSort", "setGameFilter", "highlight"]

Route = Literal[
    "/home",
    "/memory-game/setup",
    "/memory-game/play/1",
    "/memory-game/play/2",
    "/memory-game/play/3",
    "/history-games",
    "/my-records",
    "/profile",
]

SortValue = Literal["highest", "lowest", "newest", "oldest"]   # כמו SortKey ב-history.ts

GameId = Literal[1, 2, 3, 4, 5, 6, 7, 8]                       # המזהים מתוך gamesArr

ElementId = Literal[
    "profile-phone",
    "profile-email",
    "history-sort",
    "history-filter",
    "memory-levels",
    "my-goals",
]


class AgentAction(BaseModel):
    """פעולה אחת ש-Angular יבצע."""

    type: ActionType                  # סוג הפעולה, תמיד חובה
    route: Route | None               # רק ל-navigate
    value: SortValue | None           # רק ל-setSort
    gameId: GameId | None             # רק ל-setGameFilter. \u200FNone = כל המשחקים
    elementId: ElementId | None       # רק ל-highlight


class NavigationResult(BaseModel):
    """התשובה המלאה שהמודל חייב להחזיר."""

    intent: Literal["navigate", "coach", "other"]   # מה המשתמשת רוצה
    reply: str                                      # הטקסט שיוצג בצ'אט
    actions: list[AgentAction]                      # לפי סדר הביצוע


# מפתח ה-API נקרא אוטומטית מ-OPENAI_API_KEY שב-.env
client = OpenAI(base_url=config.BASE_URL, timeout=30)
limiter = UsageLimiter()        # מופע אחד לכל השרת, כדי שהספירה תישמר

SYSTEM_PROMPT = """זהו פרויקט לימודי בפיתוח תוכנה. את רכיב הניווט של אפליקציית web: תפקידך להמיר בקשה של משתמשת לפעולות ממשק מתוך רשימה סגורה. עני בעברית, בקצרה ובנימוס.
מפת האתר:
/home - דף הבית, כרטיסי המשחקים
/memory-game/setup - בחירת רמה למשחק הזיכרון (id להדגשה: memory-levels)
/memory-game/play/1, /2, /3 - משחק זיכרון ברמה קלה, בינונית, קשה
/history-games - היסטוריית משחקים, עם מיון וסינון (history-sort, history-filter)
/my-records - השיאים והיעדים שלי (my-goals)
/profile - הפרטים שלי (profile-phone, profile-email)

המשחקים (gameId):
1 משחק הזיכרון, 2 צפרדעים באגם, 3 ניחוש מספרים, 4 ניחוש מילים,
5 חיפוש מילים, 6 חיפוש תמונות, 7 חיפוש צבעים, 8 חיפוש צלילים

העמוד הנוכחי: {current_route}

כללים:
1. מיון וסינון פועלים רק בעמוד ההיסטוריה. מעמוד אחר הוסיפי לפניהם navigate אליו.
2. שאלה על התקדמות, ביצועים או יעדים: intent=coach, בלי פעולות.
3. שאלה שלא קשורה לאתר: intent=other, תשובה מנומסת ובלי פעולות.
4. בקשה לשחק ברמה מסוימת: navigate ישירות אל /memory-game/play/1 לרמה קלה, /memory-game/play/2 לבינונית, /memory-game/play/3 לקשה או הכי קשה. רק כשלא צוינה רמה: /memory-game/setup.
5. ב-reply אל תזכירי שמות טכניים כמו נתיבים או id.
בכל פעולה, שדות שלא רלוונטיים אליה מקבלים null.

מבנה התשובה:
כל פעולה היא אובייקט עם חמשת השדות האלה בדיוק, בלי שדות אחרים:
type, route, value, gameId, elementId
type הוא אחד מאלה: navigate, setSort, setGameFilter, highlight
value הוא אחד מאלה: highest, lowest, newest, oldest

דוגמה, מיון היסטוריית המשחקים מהישן לחדש כשהעמוד הנוכחי אינו ההיסטוריה:
[
 {{"type": "navigate", "route": "/history-games", "value": null, "gameId": null, "elementId": null}},
 {{"type": "setSort", "route": null, "value": "oldest", "gameId": null, "elementId": null}}
]

דוגמה, איפה רואים את כתובת המייל:
[
 {{"type": "navigate", "route": "/profile", "value": null, "gameId": null, "elementId": null}},
 {{"type": "highlight", "route": null, "value": null, "gameId": null, "elementId": "profile-email"}}
]
"""

# איזה שדה חובה בכל סוג פעולה. ב-setGameFilter\u200F null תקין (כל המשחקים)
REQUIRED_FIELD = {"navigate": "route", "setSort": "value", "highlight": "elementId"}


def _is_complete(action):
    """בדיקה בצד השרת: האם לפעולה יש את השדה שהיא צריכה."""
    field = REQUIRED_FIELD.get(action.type)
    return field is None or getattr(action, field) is not None


def _response(reply, status="done", actions=None, intent="other"):
    """בונה תשובה לפי החוזה המשותף."""
    return {"intent": intent, "reply": reply, "status": status,
            "actions": actions or [], "workflowId": None, "goal": None}


def run_smart_navigation(message, current_route, user_id, trace_id):
    # 1. בדיקת מכסה, לפני שמוציאים כסף על המודל
    allowed = limiter.check_and_count(user_id)
    # 2. מתחילים למדוד
    tracker = Tracker("smart_navigation", user_id, trace_id)
    if not allowed:
        tracker.save("limit_exceeded")
        return _response("הגעת למכסת הפניות להיום. אפשר לנסות שוב מחר.", "limit_exceeded")

    try:
        # 3. קריאה אחת למודל, עם פלט מובנה
        response = client.responses.parse(
            model=config.OPENAI_MODEL,
            instructions=SYSTEM_PROMPT.format(current_route=current_route),
            input=message,
            text_format=NavigationResult,      # המבנה שהמודל חייב להחזיר
        )
        tracker.add_response(response)         # ספירת טוקנים
        result = response.output_parsed        # אובייקט NavigationResult מוכן
        if result is None:                     # המודל סירב או לא החזיר מבנה
            tracker.save("ok", extra={"intent": "other", "fallback": True})
            return _response("אני יכולה לעזור רק בניווט באתר המשחקים.")

        # 4. פעולות רק בניווט, ורק פעולות שלמות
        actions = []
        if result.intent == "navigate":
            actions = [a for a in result.actions if _is_complete(a)]

        # 5. תיעוד
        tracker.save("ok", extra={
            "intent": result.intent,
            "routes": [a.route for a in actions if a.route],
            "actionCount": len(actions),
        })

        # 6. החזרה. model_dump הופך אובייקט למילון
        return _response(result.reply, actions=[a.model_dump() for a in actions],
                         intent=result.intent)

    except Exception as e:                     # תקלה לא מפילה את השרת
        tracker.save("error", error=e)
        return _response("משהו השתבש. אפשר לנסות שוב.", "error")