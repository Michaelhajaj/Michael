# פלטפורמת חיפוש דירות למכירה

מאגדת מודעות ממספר אתרים, מסירה כפילויות (אותה דירה בכמה אתרים → תוצאה אחת עם כמה קישורים),
ומבינה חיפוש חופשי בעברית: `4 חדרים בתל אביב עד 4 מיליון עם מעלית וחניה`.

## הרצה
    cd apartments
    python3 server.py          # http://localhost:8000 (טוען נתוני דמו בהפעלה ראשונה)
    python3 crawl.py yad2      # סריקה של אתר (אחרי שהסקרייפר אומת)
    python3 -m pytest tests

## מבנה
- `core/` – מודל אחיד, SQLite, מפענח חיפוש בעברית, חיפוש + איחוד כפילויות
- `scrapers/` – סקרייפר לכל אתר (`Scraper.fetch()` מחזיר `Listing`). כרגע: `demo`, `yad2` (לא נבדק!)
- `web/index.html` – ממשק RTL

## סקרייפרים עם Playwright (להרצה על המחשב שלך)
    pip install playwright && playwright install chromium
    python tools/record.py "https://www.yad2.co.il/realestate/forsale"
חלון דפדפן נפתח – חפש דירות וגלול, ואז Enter בטרמינל. כל תשובות ה-JSON נשמרות ל-`captures/`
(`_index.txt` מציג כתובת וגודל). שלח לי את `_index.txt` ואת הקובץ הגדול ביותר – אכוון את
`api_pattern` והמיפוי בדיוק. הממפה (`scrapers/mapping.py`) כבר מנסה לזהות מחיר/חדרים/עיר וכו' אוטומטית.

    HEADED=1 python crawl.py yad2     # עם חלון (כדי לפתור captcha ידנית)
    python crawl.py yad2 madlan       # headless

אם יש חסימת בוטים: `HEADED=1`, שימוש ב-`user_data_dir` לשמירת cookies, פרוקסי ישראלי, והשהיות ארוכות.

## קומו (סקרייפר HTML)
    python tools/snapshot.py "https://www.komo.co.il/code/nadlan/apartments-for-sale.asp"
סנן באתר (למשל אשדוד), גלול, Enter → נשמרים `snapshot.html` + `snapshot.png` + ה-URL המסונן.
    python crawl.py komo
הסקרייפר מזהה כרטיסי מודעות אוטומטית (אלמנט עם מחיר + קישור) ומפענח חדרים/קומה/מ"ר/עיר מהטקסט.
