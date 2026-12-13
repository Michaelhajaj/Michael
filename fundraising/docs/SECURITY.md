# אבטחה — מה מומש, מה חסר

## מומש (עם בדיקות במקום שצוין)
| נושא | מימוש |
|---|---|
| אין נתוני כרטיס | דף תשלום מתארח אצל הספק; בשרת נשמרים רק מזהים. |
| תרומה נספרת רק כשאושרה | `applyPaymentEvent` הוא הנתיב היחיד שמסמן `paid`; ממתין/נכשל/בוטל לא נספר. *(tests/flow)* |
| אימות Webhook | ספק Mock: HMAC-SHA256 + חותמת זמן (נגד Replay). Cardcom: טוקן סודי ב-URL + **שאילתת שרת-לשרת** לספק — גוף ה-Webhook אינו נחשב אמין. *(tests/unit)* |
| אידמפוטנטיות / אין חיוב כפול | מפתח ייחודי בטופס (UUID בכל טעינה), `unique` ב-DB, אירועי Webhook נרשמים באותה טרנזקציה עם העדכון. *(tests/flow)* |
| אין התאמת סכום ידנית | טריגר DB: תרומה מאומתת אינה ניתנת לשינוי סכום/תאריך, אינה חוזרת ל"לא שולם" ואינה נמחקת. החזרים רק דרך הספק. *(tests/flow)* |
| סכום שגוי מהספק | לא נספר, מסומן `amount_mismatch_review`. *(tests/flow)* |
| SQL Injection | שאילתות מפורמטות (`$1…`) בלבד; הפילטרים באדמין מ-allow-list קבוע. |
| XSS | React מקודד; סיפור והודעות מוצגים כטקסט (אין `dangerouslySetInnerHTML`); CSP בייצור; ייצוא CSV מנטרל נוסחאות. *(tests/unit)* |
| אימות מנהלים | bcrypt(12), JWT חתום ב-HttpOnly+Secure+SameSite=Strict (`__Host-` בייצור), תוקף 8 שעות, בדיקה מול DB בכל בקשה (משתמש פעיל + `token_version` לביטול מיידי), נעילה אחרי 5 כשלונות ל-15 דקות, Rate-limit ל-IP, זמן תגובה אחיד למשתמש לא קיים. |
| הרשאות | Middleware + בדיקת `requireAdmin(permission)` בצד שרת בכל עמוד/פעולה; 4 תפקידים. *(tests/unit)* |
| CSRF | Server Actions (בדיקת Origin מובנית ב-Next) + SameSite=Strict + בדיקת Origin ב-API ציבורי. |
| Rate limiting | ב-Postgres (תרומות, צור קשר, התחברות, סטטוס, Webhook). IP נשמר כגיבוב בלבד. *(tests/flow)* |
| Honeypot | נגד בוטים בטפסי תרומה/קשר. |
| לוגים | `logger` מסנן שדות רגישים; אין שמירת גוף Webhook; יומן ביקורת לפעולות מנהל ללא PII. *(tests/unit)* |
| כותרות | HSTS, CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy. |
| אנונימיות | ה-API והדפים הציבוריים מחזירים רק סכומים מצטברים והודעות מאושרות; שם רק אם התורם בחר; אין דוא״ל/IP/מזהים. *(tests/flow)* |
| נתוני דמה | `is_demo` מוחרג תמיד כש-`NODE_ENV=production`; סקריפט ה-seed מסרב לרוץ בייצור; ה-Mock Provider נחסם בייצור. *(tests/unit)* |

## חסר / מומלץ לפני השקה
1. **אימות דו-שלבי (TOTP) למנהלים** — לא מומש. מומלץ מאוד.
2. **CSP עם nonce** (כיום `'unsafe-inline'` לסקריפטים בגלל Next.js).
3. **Cardcom** — שלד לא נבדק מול API חי.
4. **פיוס (Reconciliation)**: אם Webhook אבד, תרומה נשארת "ממתינה". נדרש ג׳וב שמושך סטטוס מהספק ודוח התאמה מול הבנק.
5. **גיבויים** — באחריות ספק ה-DB (הפעילו PITR / גיבוי יומי ובדקו שחזור).
6. התראות על כשלי Webhook / `webhook_rejections` / ניטור (Sentry, Uptime).
7. סקירת חדירות (Pentest) בסיסית לפני השקה פומבית; `npm audit` שוטף.
8. מחיקת/אנונימיזציה של נתוני תורמים לפי מדיניות שמירה שתוחלט.
9. Rate-limit מבוסס IP תלוי בכך שה-Proxy דורס `x-forwarded-for` (Vercel עושה זאת).
