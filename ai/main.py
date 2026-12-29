import secrets                                   # השוואה בטוחה של סודות

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

import config
from coach import resume_coach, start_coach      # פונקציה חכמה 2: המאמן
from navigation import run_smart_navigation      # פונקציה חכמה 1: ניווט

app = FastAPI(title="Canuka Games Agent")        # אובייקט השרת
bearer = HTTPBearer(auto_error=False)            # קורא את הכותרת Authorization: Bearer ...


class ChatRequest(BaseModel):                    # מבנה הגוף של /chat
    message: str
    currentRoute: str
    userId: int
    traceId: str


class ResumeRequest(BaseModel):                  # מבנה הגוף של /coach/resume
    workflowId: str
    approved: bool
    feedback: str | None = None                  # לא חובה
    userId: int
    traceId: str


def verify_agent_key(x_agent_key: str = Header(default="")):    # הכותרת X-Agent-Key
    """רק מי שמכיר את הסוד (שרת C#) יכול לקרוא לסוכן."""
    # מפתח ריק בהגדרות = חוסמים הכול, כדי שלא יישאר פתוח בטעות
    if not config.AGENT_KEY or not secrets.compare_digest(
            x_agent_key.encode(), config.AGENT_KEY.encode()):
        raise HTTPException(status_code=401, detail="invalid agent key")


def get_token(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)):
    """מחזיר את הטוקן בלי המילה Bearer, כדי להעביר אותו לכלים."""
    return credentials.credentials if credentials else ""


@app.exception_handler(Exception)                # רשת ביטחון לכל חריגה שלא טופלה
def handle_error(request, exc):
    print("unhandled error:", repr(exc))         # הפרטים הטכניים רק בטרמינל
    return JSONResponse({"reply": "משהו השתבש. אפשר לנסות שוב.", "status": "error",
                         "actions": [], "workflowId": None, "goal": None})


# def ולא async def: הקריאות בפנים חוסמות, ו-FastAPI מריץ def בתהליכון נפרד
@app.post("/chat", dependencies=[Depends(verify_agent_key)])
def chat(body: ChatRequest, token: str = Depends(get_token)):
    result = run_smart_navigation(body.message, body.currentRoute,
                                  body.userId, body.traceId)
    intent = result.pop("intent", None)          # pop: מוציא את intent, הוא לא בחוזה
    if intent == "coach":                        # בקשת אימון: עוברים ל-workflow
        return start_coach(body.message, body.userId, token, body.traceId)
    return result


@app.post("/coach/resume", dependencies=[Depends(verify_agent_key)])
def coach_resume(body: ResumeRequest, token: str = Depends(get_token)):
    return resume_coach(body.workflowId, body.approved, body.feedback,
                        body.userId, token, body.traceId)