import os                        # קריאת משתני סביבה
from pathlib import Path         # בניית נתיב לקובץ

from dotenv import load_dotenv   # טעינת קובץ .env

import truststore                # שימוש במאגר התעודות של Windows
truststore.inject_into_ssl()     # מעתה Python סומך על אותן תעודות כמו Windows

# טוען את ה-.env שנמצא ליד הקובץ הזה, גם אם מריצים מתיקייה אחרת
load_dotenv(Path(__file__).with_name(".env"))

OPENAI_MODEL = os.getenv("OPENAI_MODEL", "")                      # שם המודל
CSHARP_URL = os.getenv("CSHARP_URL", "http://localhost:5000")     # כתובת שרת C#
AGENT_KEY = os.getenv("AGENT_KEY", "")                            # הסוד המשותף עם C#
BASE_URL = os.getenv("BASE_URL") or None     # כתובת הספק