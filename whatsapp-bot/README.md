# בוט וואטסאפ לעסק (Claude + WhatsApp Cloud API)

הבוט עונה ללקוחות בוואטסאפ 24/7 בשם העסק. הוא שואל את השאלות הנכונות (סוג עבודה, עיר, מידות, תמונה, מועד), ושולח לך הודעה כשיש ליד מוכן.

## מה הבוט יודע לעשות
- עונה בעברית טבעית וקצרה, כמו בוואטסאפ, ומציג את עצמו כעוזר הדיגיטלי שלך.
- **מבין תמונות.** לקוח ששולח תמונה של החדר מקבל תשובה שמתייחסת למה שרואים בה.
- **לא ממציא.** הוא לא נוקב במחירים, לא מבטיח תאריכים ולא אומר שום דבר שלא כתוב ב-`src/business.ts`.
- **שולח לך התראה בוואטסאפ** כשיש ליד, כשלקוח מבקש לדבר איתך, כשלקוח לא מרוצה, או כשהבוט לא הצליח לענות.
- **פקודות שאתה שולח לבוט מהטלפון שלך:**
  - `לידים`: 5 הלידים האחרונים
  - `עצור 05XXXXXXXX`: הבוט מפסיק לענות ללקוח הזה, ואתה ממשיך מולו בעצמך
  - `המשך 05XXXXXXXX`: הבוט חוזר לענות ללקוח
- **דף לידים:** כל הלידים בכתובת `https://<כתובת-השרת>/leads?token=<ADMIN_TOKEN>`.

## מבנה
```
src/business.ts   ← ★ הידע של הבוט: שירותים, מחירים, שעות. הקובץ שעורכים
src/prompt.ts     ← ההוראות ל-Claude ומבנה התשובה
src/brain.ts      ← הפנייה ל-Claude
src/whatsapp.ts   ← שליחה וקבלה מוואטסאפ
src/store.ts      ← זיכרון שיחות ולידים (Cloudflare KV)
src/index.ts      ← השרת עצמו
```

## ⭐ לפני שמתחילים: מספר טלפון לבוט
הבוט צריך **מספר וואטסאפ משלו**. מספר שמחובר לבוט עובד דרך המערכת של Meta, ולכן אי אפשר להשתמש בו באפליקציית וואטסאפ הרגילה.
- **ההמלצה:** קנה סים חדש (או מספר וירטואלי) לבוט, והשאר את 058-5766956 שלך לקבלת ההתראות.
- Meta הוסיפה אפשרות להשתמש באותו מספר גם באפליקציית WhatsApp Business וגם בבוט ("coexistence"). אם תרצה ללכת בדרך הזו, צריך לבדוק שהיא זמינה לך, וההתראות יצטרכו להגיע למספר אחר.

## התקנה (פעם אחת, בערך שעה)

### 1. Claude (Anthropic)
1. נכנסים ל-[console.anthropic.com](https://console.anthropic.com), פותחים חשבון ומוסיפים אמצעי תשלום.
2. **API Keys → Create Key.** שומרים את המפתח במקום בטוח.
3. **מומלץ:** בהגדרות החשבון מגדירים תקרת הוצאה חודשית (Limits), למשל 20$.

### 2. WhatsApp (Meta)
1. נכנסים ל-[developers.facebook.com](https://developers.facebook.com) → **My Apps → Create App** → סוג **Business**.
2. מוסיפים לאפליקציה את המוצר **WhatsApp**. מקבלים מספר בדיקה חינמי. אפשר להתחיל איתו, ולהוסיף את המספר האמיתי כשהכול עובד.
3. ב-**WhatsApp → API Setup** מעתיקים את ה-**Phone number ID**.
4. **טוקן קבוע:** ב-[business.facebook.com](https://business.facebook.com) → Settings → **System users** → יוצרים משתמש מערכת (Admin), משייכים אליו את האפליקציה, ולוחצים **Generate token** עם ההרשאות `whatsapp_business_messaging` ו-`whatsapp_business_management`.
   הטוקן הזמני שמופיע ב-API Setup פג תוך יום, ולכן לא מתאים לבוט.
5. ב-**App settings → Basic** מעתיקים את ה-**App secret**.
6. כדי להפעיל את הבוט ללקוחות אמיתיים, צריך לעבור **אימות עסק** (Business verification) ב-Meta Business.

### 3. העלאת השרת ל-Cloudflare
את החשבון החינמי ב-Cloudflare כבר פתחת בשביל `ai-worker`. מהמחשב, בתיקייה `whatsapp-bot`:
```bash
npm install
npx wrangler login
npx wrangler kv namespace create BOT      # מדביקים את ה-id שהוא מדפיס ב-wrangler.toml
```
ב-`wrangler.toml` מעדכנים את `WHATSAPP_PHONE_NUMBER_ID`, ואם צריך גם את `OWNER_PHONE` (המספר שמקבל התראות). אחר כך מגדירים את הסודות. כל פקודה מבקשת להדביק ערך:
```bash
npx wrangler secret put ANTHROPIC_API_KEY       # המפתח מ-Anthropic
npx wrangler secret put WHATSAPP_TOKEN          # הטוקן הקבוע מ-Meta
npx wrangler secret put WHATSAPP_APP_SECRET     # App secret
npx wrangler secret put WHATSAPP_VERIFY_TOKEN   # סיסמה שאתה ממציא, למשל michael-bot-2026
npx wrangler secret put ADMIN_TOKEN             # סיסמה שאתה ממציא, לדף הלידים
npx wrangler deploy
```
בסוף הפקודה האחרונה מופיעה כתובת, משהו כמו `https://whatsapp-bot.xxxx.workers.dev`.

### 4. חיבור וואטסאפ לשרת
ב-Meta: **WhatsApp → Configuration → Webhook → Edit**
- **Callback URL:** `https://whatsapp-bot.xxxx.workers.dev/webhook`
- **Verify token:** אותה סיסמה ששמת ב-`WHATSAPP_VERIFY_TOKEN`
- לוחצים **Verify and save**, ואז ב-**Webhook fields** מסמנים **messages** (Subscribe).

### 5. בדיקה
- שלח הודעה למספר של הבוט **מטלפון אחר**. אם אתה עובד עם מספר הבדיקה, קודם מוסיפים את הטלפון שלך לרשימת הנמענים המורשים ב-API Setup.
- שלח `לידים` מהטלפון של `OWNER_PHONE` כדי לבדוק את הפקודות.
- לוגים בזמן אמת: `npx wrangler tail`

## התראות כשלא דיברת עם הבוט 24 שעות
וואטסאפ מאפשר לבוט לשלוח לך הודעה חופשית רק אם שלחת לו הודעה ב-24 השעות האחרונות. יש שני פתרונות:
1. **הכי פשוט:** שלח לבוט `לידים` פעם ביום. זה גם מראה לך מה חדש.
2. **הכי אמין:** ב-Meta → **WhatsApp Manager → Message templates** יוצרים תבנית:
   - שם `lead_alert`, קטגוריה **Utility**, שפה **Hebrew**
   - גוף ההודעה: `התקבלה פנייה חדשה מהבוט: {{1}}`

   אחרי שהתבנית מאושרת, מורידים את סימן ה-`#` מהשורה `OWNER_ALERT_TEMPLATE` ב-`wrangler.toml` ומריצים שוב `npx wrangler deploy`. מעכשיו, אם הודעה רגילה לא עוברת, הבוט שולח לך את התבנית.

בכל מקרה, כל הלידים נשמרים גם בדף הלידים.

## עדכון הידע של הבוט
עורכים את `src/business.ts`: שירותים, אזורים ושעות. **מחירים:** כל עוד הרשימה ריקה, הבוט לא ייתן מחיר. אחרי כל שינוי מריצים `npx wrangler deploy`.

## עלויות (הערכה)
- **Claude:** בערך 1–3 סנט לכל הודעה של לקוח. הבוט משתמש ב-Claude Opus 5.5 ברמת חשיבה נמוכה. אפשר לשנות מודל ב-`CLAUDE_MODEL` וב-`CLAUDE_EFFORT` ב-`wrangler.toml`.
- **WhatsApp:** תשובות ללקוחות שפנו אליך ב-24 השעות האחרונות הן בדרך כלל ללא עלות. תבניות (כמו התראת `lead_alert`) עולות כמה אגורות. כדאי לבדוק את התמחור העדכני של Meta לישראל.
- **Cloudflare:** חינם בכמויות של עסק קטן.

## הערות
- הבוט עונה רק בנושאי העסק. Meta אוסרת להפעיל בוואטסאפ צ'אטבוט AI כללי, אבל בוט שירות לקוחות של עסק מותר. לכן אל תשנה את ההוראות כך שיענה על כל נושא.
- אם Claude לא זמין, הלקוח מקבל "מיכאל יחזור אליך בהקדם", ואתה מקבל התראה.
- שיחות נמחקות אחרי 30 יום בלי הודעות. הלידים נשמרים.
