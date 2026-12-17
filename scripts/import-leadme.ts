// ייבוא מלידמי: לקוחות, אירועים (מהיומן) ועסקאות (מחיר + תשלום).
//
//   npx tsx scripts/import-leadme.ts <leadme.json>            בדיקה בלבד – לא כותב כלום, רק מדפיס סיכום
//   npx tsx scripts/import-leadme.ts <leadme.json> --execute  כתיבה למסד הנתונים (לפי DATABASE_URL)
//
// הכללים:
// - לקוח = מוסד. רשומות עם אותו שם מוסד (או, בלי מוסד, אותו טלפון) מתאחדות ללקוח אחד.
// - אירוע = פגישה ביומן של לידמי (רק מקמפיין המכירות). פגישה מבוטלת → "בוטל", עבר → "הסתיים", עתידי → "סגור ומאושר".
// - עסקה מוצמדת לאירוע הקרוב ביותר של אותו לקוח (עד 120 יום). עסקה בלי אירוע → אירוע חדש בתאריך העסקה.
// - "שולם" → נרשם תשלום מלא. "לא שולם" / "תשלום חלקי" → נשאר חוב (חלקי: לא ידוע כמה – נרשם בהערות).
// - כפילות: אותו לקוח, אותו סכום, עד 45 יום, פעם "חשבון עסקה" ופעם "חשבונית מס" → נספרת פעם אחת.
// - נתוני בדיקה (קמפיין "בדיקות וניסויים") מדולגים. כל רשומה שומרת את מספר הלידמי שלה בהערות, למעקב.
// - הייבוא מוחק לפני כן רק רשומות שיובאו בעבר מלידמי (מסומנות "[לידמי"), כך שאפשר להריץ שוב בבטחה.
import fs from "node:fs";
import { PrismaClient } from "@prisma/client";
import { importLeadme, type LeadmeExport } from "../src/lib/leadme-import";

const file = process.argv[2];
const execute = process.argv.includes("--execute");
if (!file) throw new Error("Usage: npx tsx scripts/import-leadme.ts <leadme.json> [--execute]");
const data = JSON.parse(fs.readFileSync(file, "utf8")) as LeadmeExport;
const prisma = execute ? new PrismaClient() : null;
importLeadme(data, prisma).then(async (r) => {
  console.log(r.summary);
  console.log(execute ? `✓ נכתבו ${r.written} לקוחות` : "בדיקה בלבד. להרצה אמיתית: --execute");
  await prisma?.$disconnect();
});
