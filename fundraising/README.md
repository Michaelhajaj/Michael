# בית מתחיל בתקווה — פלטפורמת גיוס המונים אישית (אנונימית)

אתר גיוס המונים בעברית (RTL) למשפחה צעירה בישראל: עמוד נחיתה, מערכת תרומות עם Backend ומסד נתונים, עמוד שקיפות, ואזור ניהול מאובטח.
**מצב נוכחי: מוכן לפיתוח ובדיקות. אינו מחובר לסליקה אמיתית ואסור לפתוח אותו לציבור לפני [`docs/GO_LIVE_REQUIREMENTS.md`](docs/GO_LIVE_REQUIREMENTS.md).**

> אין באתר סיפור, זהות, תורמים או נתונים מומצאים. טקסט הסיפור הוא **טקסט זמני מסומן** (תג צהוב באתר) לעריכה באזור הניהול. נתוני דמה קיימים רק ב-DB של פיתוח (`is_demo`) ומוחרגים אוטומטית בייצור.

## טכנולוגיה
Next.js 15 (App Router) · TypeScript · Tailwind CSS · PostgreSQL (`pg`, תואם Supabase/Neon/RDS) · `jose` + `bcryptjs` לאימות · Zod · בדיקות `node:test`.

## מבנה הפרויקט
```
fundraising/
├─ migrations/001_init.sql        סכמת DB + טריגרים להגנה על תרומות מאומתות
├─ scripts/                       migrate · create-admin · seed-dev (פיתוח בלבד)
├─ src/
│  ├─ middleware.ts               הגנה ראשונה על /admin
│  ├─ app/
│  │  ├─ (site)/                  בית · story · donate · thank-you · transparency · faq · contact · terms · privacy
│  │  ├─ admin/login, admin/(panel)/  סקירה · תרומות · הודעות · קמפיין · משתמשים (+ actions.ts)
│  │  ├─ api/                     donations · donations/status · webhooks/[provider] · contact · admin/export
│  │  └─ dev/mock-pay             סימולטור סליקה (פיתוח בלבד, 404 בייצור)
│  ├─ components/                 ProgressMeter · DonateForm · ShareBar · Analytics(הסכמה) · AdminForms …
│  └─ lib/                        db · donations · campaign · auth · permissions · rate-limit · logger · csv · email · stats · payments/{types,hmac,mock,cardcom,index}
├─ tests/                         unit.test.ts · flow.test.ts (אינטגרציה מול Postgres)
└─ docs/                          GO_LIVE_REQUIREMENTS · ARCHITECTURE · SECURITY · (README זה כולל פריסה)
```

## התקנה (פיתוח)
דרישות: Node 20+ (נבדק על 22), PostgreSQL 14+.
```bash
cd fundraising
npm install
createdb fundraising                      # או כל DB אחר
cp .env.example .env.local                # ומלאו: DATABASE_URL, ADMIN_SESSION_SECRET (openssl rand -base64 48), IP_HASH_SALT
npm run db:migrate
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='סיסמה-ארוכה-12+' npm run admin:create
npm run db:seed-dev                       # אופציונלי: נתוני דמה מסומנים (נמחקים: npm run db:seed-dev -- --clean)
```
## הפעלה
```bash
npm run dev          # http://localhost:3000   (סליקה: mock → /dev/mock-pay מדמה דף תשלום + Webhook חתום)
npm run build && npm start
npm run typecheck
DATABASE_URL=postgres://…/fundraising_test npm test   # DB ייעודי לבדיקות, שמו חייב להכיל "test" (הבדיקות מרוקנות טבלאות!)
```
כניסה לניהול: `/admin` (ללא קישור באתר הציבורי, `noindex`).

## הוראות פריסה (Vercel + Supabase כדוגמה)
1. **DB:** צרו פרויקט Supabase (או Neon). העתיקו את ה-connection string **המאגד (pooler)**; הגדירו `DATABASE_SSL=true`. הריצו `DATABASE_URL=… npm run db:migrate` ממחשבכם.
2. **אפליקציה:** חברו את הריפו ל-Vercel, Root Directory = `fundraising`.
3. **משתני סביבה (Vercel → Settings → Environment Variables, רק ב-Production):** `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`, `DATABASE_SSL`, `ADMIN_SESSION_SECRET`, `IP_HASH_SALT`, `PAYMENT_PROVIDER` (**לא** `mock`), פרטי הספק, `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_NOTIFY_EMAIL`, `NEXT_PUBLIC_GA_ID` (אופציונלי), `FEE_ESTIMATE_PERCENT` (אופציונלי). **לא** מגדירים `NEXT_PUBLIC_LEGAL_REVIEWED=true` עד אישור עו״ד.
4. **חשבון בעלים:** `DATABASE_URL=… ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run admin:create`.
5. **דומיין + HTTPS**, וכתובת ה-Webhook אצל הספק: `https://<domain>/api/webhooks/<provider>` (ל-Cardcom הטוקן נוסף אוטומטית).
6. **גיבויים:** הפעילו גיבוי יומי/PITR ב-DB ובדקו שחזור.
7. עברו על **רשימת ההשקה** ב-`docs/GO_LIVE_REQUIREMENTS.md` סעיף 4. רק בסופה — "פתיחת תרומות" באזור הניהול → קמפיין.
אפשר לפרוס גם בכל שרת Node/Docker (`npm run build && npm start`) מאחורי Proxy עם HTTPS שדורס `X-Forwarded-For`.

## שירותים חיצוניים לפתוח
| שירות | למה | חובה |
|---|---|---|
| ספק סליקה ישראלי מורשה (Cardcom/Tranzila/Meshulam/PayPlus…) | קבלת תשלומים, Webhook, החזרים | ✅ (+ ישות עוסק/חברה/עמותה, חשבון בנק) |
| PostgreSQL מנוהל (Supabase/Neon) | נתונים + גיבויים | ✅ |
| אחסון (Vercel/Render/Railway) | הרצת האתר | ✅ |
| דומיין | כתובת האתר | ✅ |
| Resend (או SMTP) | אישורי תרומה והתראות | ✅ |
| Google Analytics 4 | סטטיסטיקה (רק לאחר הסכמה) | ❌ |
| Sentry / Uptime | ניטור | מומלץ |
| עו״ד ורו״ח | תנאים, פרטיות, מיסוי, אנונימיות | ✅ |

## עלויות חודשיות צפויות
תשתית: כ-**$0–70** (≈ ₪0–250) לחודש + דומיין (~₪50–100 לשנה) + **עמלות סליקה** (לפי הצעת הספק; הגדול שבסעיפים). פירוט והסתייגויות ב-`docs/GO_LIVE_REQUIREMENTS.md` סעיף 5. המספרים הערכה בלבד.

## מה נבדק
17+ בדיקות אוטומטיות: חתימות Webhook, Replay, כפל אירועים, מפתח אידמפוטנטיות, סכום שגוי, כישלון/ביטול, אי-מחיקה/שינוי של תרומה מאומתת (טריגר DB), הודעות ופרטיות, Rate-limit, CSV Injection, הרשאות, רדקציית לוגים, חסימת Mock בייצור. נבדקו ידנית (Playwright): תרומה מקצה לקצה עם סימולטור, התחברות/נעילה לניהול, מובייל/דסקטופ. **לא נבדק:** סליקה אמיתית, שליחת דוא״ל אמיתית, עומסים, נגישות מול קורא מסך אמיתי.

## מסמכים
[GO_LIVE_REQUIREMENTS](docs/GO_LIVE_REQUIREMENTS.md) · [SECURITY](docs/SECURITY.md) · [ARCHITECTURE](docs/ARCHITECTURE.md)
