# Canuka Games

אתר משחקי זיכרון עם סוכן חכם בצ'אט צדדי. הסוכן מנווט באתר, ממיין ומסנן, מסכם את ההתקדמות ומציע יעד שנשמר רק אחרי אישור.

## מבנה הפרויקט

```
angularProject  (4200)  ->  MyServer (C#, 5000)  ->  ai (Python, 8000)  ->  ספק המודל
```

| תיקייה | תפקיד |
|---|---|
| `angularProject/` | האתר (Angular 22) |
| `MyServer/` | שרת ה-API (‏‎.NET 8). הנתונים נשמרים ב-`data.json` |
| `ai/` | הסוכן (Python, FastAPI) |

הדפדפן מדבר רק עם שרת ה-C#, ורק שרת ה-C# מדבר עם Python.

## דרישות מוקדמות

- ‏‎.NET SDK 8
- Python 3.12
- Node.js 24 (כולל npm)
- מפתח API של ספק המודל

## התקנה (פעם אחת)

כל הפקודות הן ב-PowerShell, מהתיקייה הראשית של הפרויקט.

### 1. Python

```powershell
cd ai
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
cd ..
```

### 2. Angular

```powershell
cd angularProject
npm install
cd ..
```

### 3. קובצי הגדרות

שני הקבצים האלה מכילים סודות, ולכן הם לא נשמרים ב-git ויש ליצור אותם.

**`ai/.env`**

```env
OPENAI_API_KEY=foo
OPENAI_MODEL=bar
# כתובת הספק. משאירים ריק כשעובדים ישירות מול OpenAI
BASE_URL=
CSHARP_URL=http://localhost:5000
AGENT_KEY=baz
```

**`MyServer/appsettings.Development.json`**

```json
{
  "Agent": {
    "AgentKey": "baz"
  }
}
```

`AGENT_KEY` ו-`AgentKey` חייבים להיות **זהים**. זה הסוד המשותף בין שני השרתים, ואפשר לבחור כל מחרוזת ארוכה ואקראית.

## הרצה

פותחים **שלושה טרמינלים** ומשאירים את כולם פתוחים.

**טרמינל 1: שרת C#**

```powershell
cd MyServer
dotnet run
```

**טרמינל 2: הסוכן**

```powershell
cd ai
.venv\Scripts\uvicorn main:app --reload --port 8000
```

**טרמינל 3: האתר**

```powershell
cd angularProject
npm start
```

אחר כך פותחים בדפדפן את `http://localhost:4200`, נרשמים או מתחברים, ולוחצים על כפתור **עוזר**.

לעצירת שרת: `Ctrl+C` בטרמינל שלו.

## מה אפשר לבקש מהסוכן

- "תפתחי לי משחק זיכרון ברמה הכי קשה"
- "תראי לי את המשחקים שלי מהגבוה לנמוך"
- "איפה הטלפון שלי?"
- "איך אני מתקדמת?" (מציג סיכום ויעד לאישור)

עלויות ושימוש: `http://localhost:4200/ai-usage`

## כלים לבדיקה

| כלי | שימוש |
|---|---|
| `http://localhost:8000/docs` | ‏Swagger של שרת הסוכן |
| `MyServer/agent.http` | בקשות מוכנות דרך התוסף REST Client |
| `ai/try_agent.py` | בדיקת הניווט החכם בלי האתר: `.venv\Scripts\python try_agent.py` מתוך `ai` |

אין לשמור ב-git פרטי התחברות אמיתיים בתוך `agent.http`.

## כדאי לדעת

- אחרי הפעלה מחדש של שרת ה-C# צריך **להתנתק ולהתחבר שוב**.
- יעד שמחכה לאישור נמחק כששרת הסוכן מופעל מחדש.
- יש מגבלה של 30 פניות ביום לכל משתמשת. הפעלה מחדש של שרת הסוכן מאפסת אותה.

## תקלות נפוצות

| מה רואים | מה לבדוק |
|---|---|
| "הסוכן לא זמין כרגע" | ששרת הסוכן (טרמינל 2) רץ, ושמפתח הסוכן זהה בשני הקבצים |
| "צריך להתחבר מחדש" | להתנתק ולהתחבר שוב |
| "אין חיבור לשרת" | ששרת ה-C# (טרמינל 1) רץ |
| "משהו השתבש" | את `errorMessage` ברשומה האחרונה תחת `aiLogs` בקובץ `MyServer/data.json` |
