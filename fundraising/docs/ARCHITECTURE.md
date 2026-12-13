# ארכיטקטורה

```
דפדפן ──► Next.js (App Router, TS, Tailwind RTL)
            ├─ דפים ציבוריים (Server Components → Postgres, רק נתונים מאומתים)
            ├─ /api/donations          יצירת תרומה "ממתינה" + כתובת תשלום מתארחת
            ├─ /api/webhooks/[provider] אימות → applyPaymentEvent (טרנזקציה אחת)
            ├─ /api/donations/status    סקר סטטוס לעמוד תודה (ref אקראי 128-bit)
            ├─ /api/contact, /api/admin/export
            └─ /admin/* (Server Actions + requireAdmin)
Payments: PaymentProvider (types.ts) ← mock (dev) | cardcom (שלד) | ספק נוסף = קובץ אחד
Postgres: campaign, donations(+trigger), webhook_events, refunds, admin_users, audit_log, rate_limits, contact_messages
```
זרימת תרומה: טופס → `POST /api/donations` (אימות Zod, Rate-limit, מפתח אידמפוטנטיות) → שורה `pending` → redirect לדף הספק → הספק שולח Webhook → אימות → `paid` (רק אם הסכום תואם) → אימייל → עמוד התודה מזהה `paid`.

הרחבה: ריבוי קמפיינים (להוסיף `campaign_id`), אנגלית (להוציא מחרוזות ל-i18n; ה-RTL כבר דרך `dir`), תרומה חודשית (ספק Tokenization), מטבעות (כיום `ILS` ב-CHECK).
