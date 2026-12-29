import httpx        # ספרייה לשליחת בקשות HTTP

import config

TIMEOUT = 10        # שניות. בלי זה בקשה תקועה תעכב את הסוכן


def _bearer(token):
    """בונה את הכותרת שמזהה את המשתמשת."""
    return {"Authorization": f"Bearer {token}"}


def get_my_wins(token):
    response = httpx.get(f"{config.CSHARP_URL}/api/wins/mine",
                         headers=_bearer(token), timeout=TIMEOUT)
    response.raise_for_status()      # תשובת 401 או 500 הופכת לחריגה
    return response.json()           # רשימת ניצחונות


def save_goal(token, goal):
    response = httpx.post(f"{config.CSHARP_URL}/api/goals",
                          json=goal, headers=_bearer(token), timeout=TIMEOUT)
    response.raise_for_status()
    return response.json()           # היעד כפי שנשמר


def save_log(entry):
    # לוג נשלח עם מפתח הסוכן, לא עם טוקן של משתמשת
    response = httpx.post(f"{config.CSHARP_URL}/api/ai-logs",
                          json=entry, headers={"X-Agent-Key": config.AGENT_KEY},
                          timeout=TIMEOUT)
    response.raise_for_status()