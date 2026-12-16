# זלדי CRM – ככה עושים שמח ⭐

מערכת ניהול לקוחות, אירועים, גבייה ואוטומציות וואטסאפ לעסק "זלדי – ככה עושים שמח".
עברית מלאה (RTL), Mobile First (אפשר להתקין כאפליקציה במסך הבית), בשפת המותג של זלדי.

**טכנולוגיה:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · Prisma · SQLite (פיתוח) / Postgres (פרודקשן)

## הפעלה מקומית

```bash
npm install
cp .env.example .env        # ולערוך סיסמה וסודות
npx prisma db push          # יצירת מסד הנתונים
npm run db:seed             # נתוני דוגמה (אופציונלי – מוחק נתונים קיימים!)
npm run dev                 # http://localhost:3000   (סיסמת ברירת מחדל: zeldi1234)
```

## מבנה

| נתיב | מה יש שם |
|---|---|
| `/` | דשבורד: אירועי היום, 7 ימים קרובים, חובות, שריונים ולידים |
| `/customers` · `/customers/[id]` | רשימת לקוחות/לידים + כרטיס לקוח: חיוג/וואטסאפ, קוביית "האירוע המרכזי", פעולות מהירות, היסטוריה, מסמכים חתומים, הודעות |
| `/events/new` · `/events/[id]` | יצירת אירוע (כולל לקוח חדש בזרימה אחת), תשלומים ומקדמות, סטטוס, הודעות |
| `/calendar` | יומן: חודש / שבוע / יום / רשימה, סינון לפי ציוד, מפעילה וסטטוס |
| `/collections` | גבייה וחובות – אירועים שהסתיימו ולא שולמו במלואם, ממוינים לפי ימים מאז האירוע |
| `/automations` | עריכת תבניות ההודעות (עם משתנים ותצוגה מקדימה בסגנון וואטסאפ), תזמון, יומן שליחות |
| `/settings` | מפעילות, פרטי תשלום, דגשים כלליים, חתימה |

קבצים מרכזיים:
- `prisma/schema.prisma` – הסכמה (Customer, Event, Payment, Document, Operator, MessageTemplate, MessageLog, Setting)
- `src/lib/automations.ts` – מנוע האוטומציות
- `src/lib/whatsapp.ts` – ספקי וואטסאפ (Green API / Cloud API / mock)
- `src/lib/templates.ts` – תבניות ברירת מחדל ומשתנים
- `src/lib/invoicing.ts` – ממשק מוכן לסאמיט / iCount
- `src/app/actions.ts` – כל הפעולות (Server Actions)

## אוטומציות וואטסאפ

| טריגר | מתי | תנאי |
|---|---|---|
| תזכורת לפני האירוע | 3 ימים לפני, 10:00 | אירוע "סגור ומאושר" |
| תודה וגבייה | למחרת האירוע, 10:00 | האירוע הסתיים. התוכן מותאם: יתרה + פרטי תשלום, או תודה בלבד אם שולם |
| תזכורת תשלום עדינה | יומיים אחרי הודעת התודה, 10:00 | רק אם עדיין יש יתרה פתוחה |

- הימים והשעות ניתנים לשינוי במסך "הודעות ואוטומציות" (לפי שעון ישראל).
- כל הודעה נשלחת פעם אחת בלבד לכל אירוע (מפתח ייחודי ביומן). שליחה שנכשלה תנוסה שוב בהרצה הבאה.
- אירוע "סגור ומאושר" שהיום שלו עבר מסומן אוטומטית כ"הסתיים".
- אפשר לכבות הודעות אוטומטיות לאירוע מסוים מטופס האירוע.

### הפעלת ה-Cron (מומלץ כל 15 דקות)
- **Vercel:** `vercel.json` כבר מוגדר. Vercel שולח `Authorization: Bearer $CRON_SECRET`. שימו לב: בתוכנית החינמית Vercel מריץ Cron פעם ביום בלבד, ולכן שם עדיף שירות חיצוני.
- **שירות חיצוני** (cron-job.org, GitHub Actions וכו'): `GET https://<domain>/api/cron/automations?key=<CRON_SECRET>`
- **שרת משלכם:** `*/15 * * * * cd /srv/zeldi-crm && npm run cron`

### חיבור וואטסאפ
- **Green API** (הכי פשוט – מחבר את המספר הקיים בסריקת QR): `WHATSAPP_PROVIDER=greenapi` + `GREEN_API_INSTANCE_ID`, `GREEN_API_TOKEN`.
- **WhatsApp Cloud API** (Meta): `WHATSAPP_PROVIDER=cloud` + `WA_CLOUD_PHONE_NUMBER_ID`, `WA_CLOUD_TOKEN`.
  ⚠️ ב-Cloud API הודעת טקסט חופשי מגיעה רק בתוך 24 שעות מההודעה האחרונה של הלקוח. להודעות אוטומטיות יש לאשר אצל Meta תבניות (Message Templates) ולהתאים את `sendCloudApi`.
- ברירת המחדל `mock` – לא נשלח כלום, ההודעות רק נרשמות ביומן (🧪). כך אפשר לבדוק בבטחה.

## מעבר ל-Postgres (פרודקשן)
1. ב-`prisma/schema.prisma` לשנות `provider = "sqlite"` ל-`"postgresql"`.
2. `DATABASE_URL="postgresql://..."` (Neon / Supabase / Vercel Postgres).
3. `npx prisma db push`.

## חשבוניות וקבלות (עתידי)
`src/lib/invoicing.ts` מגדיר ממשק `InvoiceProvider` עם שלד לסאמיט ול-iCount. כדי להפעיל צריך לממש את `createReceipt`, להגדיר `INVOICE_PROVIDER` ואת פרטי ההתחברות, ולקרוא לו מ-`addPayment`/`markPaid`. מספר הקבלה והקישור יישמרו בשדות `receiptNumber`/`receiptUrl` של התשלום.

## מותג
צבעים: סגול עמוק `#4D2A7C`, סגול-פטל `#AC5081`, גרדיאנט סגול→ורוד→כתום, ופינה מעוגלת בקשת גדולה כמו בפלאיירים.
גופנים: Rubik לכותרות, Assistant לטקסט, וכתב היד של זלדי (ZeldiYad Zorem, בגרסה הדקה) לברכה בדשבורד.
