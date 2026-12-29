import time                              # מדידת זמנים
from contextlib import contextmanager    # מאפשר לכתוב: with tracker.step(...)
from datetime import date       # התאריך של היום
from threading import Lock      # נעילה מפני בקשות במקביל

import config

# מחיר בדולרים למיליון טוקנים. יש לעדכן לפי המחיר האמיתי של המודל
PRICE_PER_1M = {
    "SAI2": {"input": 0.0, "output": 0.0},
}


class Tracker:
    """אוסף נתונים על הרצה אחת של פונקציה חכמה, ושומר רשומת לוג אחת."""

    def __init__(self, feature, user_id, trace_id):
        self.feature = feature              # איזו פונקציה רצה
        self.user_id = user_id              # מי ביקשה
        self.trace_id = trace_id            # מזהה שמלווה את הבקשה בכל השכבות
        self.input_tokens = 0
        self.output_tokens = 0
        self.model_calls = 0
        self.tool_names = []                # שמות הכלים שנקראו
        self.steps = {}                     # שם שלב -> זמן במילישניות
        self.start = time.perf_counter()    # שעון עצר לזמן הכולל

    def add_response(self, resp):
        """נקרא אחרי כל קריאה למודל."""
        self.model_calls += 1
        if resp.usage:                      # ייתכן שספק לא יחזיר נתוני שימוש
            self.input_tokens += resp.usage.input_tokens
            self.output_tokens += resp.usage.output_tokens

    def add_tool_call(self, name):
        """נקרא בכל קריאה לכלי."""
        self.tool_names.append(name)

    @contextmanager
    def step(self, name):
        """מודד כמה זמן לקח הקוד שבתוך ה-with."""
        started = time.perf_counter()
        try:
            yield                           # כאן רץ הקוד שבתוך ה-with
        finally:                            # נמדד גם אם הייתה חריגה
            elapsed = (time.perf_counter() - started) * 1000
            # שלב שרץ פעמיים (יעד אחר) מצטבר
            self.steps[name] = round(self.steps.get(name, 0) + elapsed, 1)

    def save(self, status, extra=None, error=None):
        """מחשב עלות וזמן כולל ושולח ל-C#."""
        price = PRICE_PER_1M.get(config.OPENAI_MODEL, {"input": 0.0, "output": 0.0})
        cost = (self.input_tokens * price["input"]
                + self.output_tokens * price["output"]) / 1_000_000

        # שמות השדות חייבים להתאים ל-AiLog.cs
        entry = {
            "traceId": self.trace_id,
            "userId": self.user_id,
            "feature": self.feature,
            "model": config.OPENAI_MODEL,
            "inputTokens": self.input_tokens,
            "outputTokens": self.output_tokens,
            "costUsd": round(cost, 6),
            "modelCalls": self.model_calls,
            "toolCalls": len(self.tool_names),      # ב-C# זה מספר
            "latencyMs": round((time.perf_counter() - self.start) * 1000, 1),
            "status": status,
            "errorMessage": str(error) if error else None,
            # ** פורס את המילון שהתקבל, ומוסיף לו כלים וזמני שלבים
            "extra": {**(extra or {}), "tools": self.tool_names, "steps": self.steps},
        }

        try:
            import csharp_client            # נכתב במשימה 2.2
            csharp_client.save_log(entry)
        except Exception as e:              # תקלה בלוג לא מפילה את הסוכן
            print(f"log not saved: {e}")


class UsageLimiter:
    """מגביל את מספר הקריאות של כל משתמשת ביום."""

    def __init__(self, daily_limit=30):
        self.daily_limit = daily_limit
        self.counts = {}            # (user_id, תאריך) -> מספר קריאות
        self.lock = Lock()

    def check_and_count(self, user_id):
        """מחזירה False אם המכסה נגמרה, ואחרת סופרת ומחזירה True."""
        key = (user_id, date.today())       # מחר המפתח שונה, והספירה מתחילה מאפס
        with self.lock:                     # רק בקשה אחת בכל פעם בודקת ומעדכנת
            used = self.counts.get(key, 0)
            if used >= self.daily_limit:
                return False
            self.counts[key] = used + 1
            return True