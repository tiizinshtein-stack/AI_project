from navigation import run_smart_navigation

SENTENCES = [
    ("תפתחי לי משחק זיכרון ברמה הכי קשה", "navigate /memory-game/play/3"),
    ("תראי לי את המשחקים שלי מהגבוה לנמוך", "navigate /history-games, setSort highest"),
    ("איפה רואים את מספר הטלפון שלי?", "navigate /profile, highlight profile-phone"),
    ("איך אני מתקדמת במשחק הזיכרון?", "coach"),
    ("מה שעת עכשיו?", "other"),
]

for number, (sentence, expected) in enumerate(SENTENCES, start=1):
    result = run_smart_navigation(sentence, "/home", 111, f"foo-{number}")
    # מציגים רק שדות שיש בהם ערך
    actions = [{k: v for k, v in a.items() if v is not None} for a in result["actions"]]
    print(f"\n{number}. {sentence}")
    print("   צפוי:  ", expected)
    print("   status:", result["status"], "| intent:", result["intent"])
    print("   actions:", actions)
    print("   reply: ", result["reply"])