// תבניות הודעה: ברירות מחדל + מנוע החלפת משתנים
import type { Customer, Event, Operator } from "@prisma/client";
import { ACTIVITY_TYPES, type ActivityType } from "./constants";
import { fmtDateLong, fmtDayMonth, fmtWeekday, hm } from "./dates";
import { ils, prettyPhone } from "./format";
import { balanceOf } from "./money";
import type { SettingKey } from "./settings";

export const DEFAULT_TEMPLATES = [
  {
    key: "REMINDER_BEFORE",
    name: "תזכורת לפני האירוע",
    description: "נשלחת אוטומטית X ימים לפני אירוע סגור ומאושר",
    offsetDays: 3,
    sendHour: 10,
    body: `היי {{שם_פרטי}} 💜
מזכירה בשמחה – עוד מעט נפגשים! 🎉

📅 {{יום}}, {{תאריך}} בשעה {{שעה}}
📍 {{כתובת}}
⭐ {{פירוט}}
👥 {{משתתפים}} משתתפים

דגשים לקראת ההגעה:
{{דגשים}}

איש קשר בשטח: {{איש_קשר_בשטח}}
משהו השתנה? כתבו לי כאן ונסדר 😊
{{חתימה}}`,
  },
  {
    key: "THANKS_PAYMENT",
    name: "תודה וגבייה (למחרת האירוע)",
    description: "נשלחת למחרת האירוע בשעה שנקבעה",
    offsetDays: 1,
    sendHour: 10,
    body: `שמחנו לשמח אתכם אתמול! 🎉
{{שם_פרטי}}, תודה ענקית על האירוח החם 💜

{{פרטי_תשלום}}

מחכה כבר לשמח אתכם שוב ⭐
{{חתימה}}`,
  },
  {
    key: "PAYMENT_FOLLOWUP",
    name: "תזכורת תשלום עדינה",
    description: "נשלחת X ימים אחרי הודעת התודה – רק אם עדיין יש יתרה פתוחה",
    offsetDays: 2,
    sendHour: 10,
    body: `היי {{שם_פרטי}}, רק תזכורת קטנה ועדינה 🌸
נשארה יתרה של {{יתרה}} עבור {{פעילות}} מ-{{תאריך}}.

{{הוראות_תשלום}}

אם כבר הוסדר – תודה רבה ותתעלמו 💜
{{חתימה}}`,
  },
  {
    key: "MANUAL_REMINDER",
    name: "תזכורת ידנית כללית",
    description: "לשליחה ידנית מכרטיס האירוע",
    offsetDays: 0,
    sendHour: 10,
    body: `היי {{שם_פרטי}} 💜
רציתי לוודא שהכל מוכן ל{{פעילות}} ב{{יום}} {{תאריך}} בשעה {{שעה}} 🎉
📍 {{כתובת}}

יש שאלות? אני כאן 😊
{{חתימה}}`,
  },
] as const;

export const TEMPLATE_VARIABLES: [string, string][] = [
  ["שם", "שם הלקוח המלא"],
  ["שם_פרטי", "שם פרטי / איש קשר"],
  ["תאריך", "תאריך האירוע"],
  ["יום", "יום בשבוע"],
  ["שעה", "שעת התחלה"],
  ["כתובת", "כתובת האירוע"],
  ["פעילות", "סוג ההפעלה"],
  ["פירוט", "פירוט ציוד / הפעלה"],
  ["משתתפים", "כמות משתתפים"],
  ["איש_קשר_בשטח", "שם + טלפון בשטח"],
  ["דגשים", "דגשים ללקוח (או ברירת המחדל)"],
  ["מפעילה", "שם המפעילה"],
  ["מחיר", "מחיר סופי"],
  ["שולם", "סכום ששולם"],
  ["יתרה", "יתרה לתשלום"],
  ["פרטי_תשלום", "יתרה + הוראות תשלום (או תודה אם שולם)"],
  ["הוראות_תשלום", "הוראות תשלום מההגדרות"],
  ["חתימה", "חתימה"],
];

type Ctx = {
  event: Event & { operator?: Operator | null };
  customer: Customer;
  settings: Record<SettingKey, string>;
};

export function templateVars({ event, customer, settings }: Ctx): Record<string, string> {
  const act = ACTIVITY_TYPES[event.activityType as ActivityType]?.label ?? event.activityType;
  const first = (customer.contactName || customer.name).trim().split(/\s+/)[0];
  const balance = balanceOf(event);
  const site = [event.siteContactName, event.siteContactPhone && prettyPhone(event.siteContactPhone)]
    .filter(Boolean)
    .join(" ");
  return {
    שם: customer.name,
    שם_פרטי: first,
    תאריך: fmtDayMonth(event.startAt),
    תאריך_מלא: fmtDateLong(event.startAt),
    יום: fmtWeekday(event.startAt),
    שעה: hm(event.startAt),
    כתובת: [event.address, event.city].filter(Boolean).join(", ") || "—",
    פעילות: act,
    פירוט: event.equipmentDetails || act,
    משתתפים: event.participants ? String(event.participants) : "—",
    איש_קשר_בשטח: site || "—",
    דגשים: event.clientNotes?.trim() || settings.default_client_notes,
    מפעילה: event.operator?.name ?? "",
    מחיר: ils(event.price),
    שולם: ils(event.paidAmount),
    יתרה: ils(balance),
    הוראות_תשלום: settings.payment_instructions,
    פרטי_תשלום:
      balance > 0
        ? `מצורפים פרטי התשלום להסדרת היתרה – ${ils(balance)}:\n${settings.payment_instructions}`
        : "התשלום התקבל במלואו – תודה רבה! 🙏",
    חתימה: settings.signature,
  };
}

export function renderTemplate(body: string, vars: Record<string, string>) {
  return body.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}

/** מוודא שכל תבניות ברירת המחדל קיימות במסד */
export async function ensureTemplates() {
  const { prisma } = await import("./db");
  for (const t of DEFAULT_TEMPLATES) {
    await prisma.messageTemplate.upsert({
      where: { key: t.key },
      update: {},
      create: { ...t },
    });
  }
}
