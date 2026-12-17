// מנוע האוטומציות – מורץ ע"י Cron (מומלץ כל 15 דקות). בטוח להרצה חוזרת (idempotent).
//
// טריגר 1 – REMINDER_BEFORE: X ימים לפני אירוע "סגור ומאושר" (ברירת מחדל 3), החל מהשעה שנקבעה.
//            אם האירוע נקבע מאוחר יותר (פחות מ-X ימים לפניו) – התזכורת יוצאת ביום הראשון האפשרי.
// טריגר 2 – THANKS_PAYMENT: למחרת האירוע (X=1) בשעה 10:00. התוכן מותאם: יתרה + פרטי תשלום, או תודה בלבד אם שולם.
// טריגר 3 – PAYMENT_FOLLOWUP: X ימים (ברירת מחדל 2) אחרי שנשלחה הודעת התודה/גבייה – רק אם עדיין יש יתרה פתוחה.
//
// לפני הטריגרים: אירועים "סגור ומאושר" שהיום שלהם עבר מסומנים אוטומטית כ"הסתיים".

import { addDays, startOfDay } from "date-fns";
import { prisma } from "./db";
import { dayDiff, nowIL } from "./dates";
import { buildMessage, sendAndLog } from "./messaging";
import { balanceOf } from "./money";
import { ensureTemplates } from "./templates";

export type AutomationReport = {
  ranAt: string;
  completed: number;
  sent: { trigger: string; eventId: string; customer: string; status: string }[];
  skipped: number;
  errors: string[];
};

export async function runAutomations(now: Date = new Date()): Promise<AutomationReport> {
  await ensureTemplates();
  const il = nowIL();
  const nowMs = now.getTime();
  const hour = il.getHours();
  const todayStart = startOfDay(il);
  const report: AutomationReport = { ranAt: now.toISOString(), completed: 0, sent: [], skipped: 0, errors: [] };

  // 0) סגירה אוטומטית של אירועים שעברו
  const done = await prisma.event.updateMany({
    where: { status: "CONFIRMED", startAt: { lt: todayStart } },
    data: { status: "COMPLETED" },
  });
  report.completed = done.count;

  const tpls = Object.fromEntries((await prisma.messageTemplate.findMany()).map((t) => [t.key, t]));

  const fire = async (trigger: string, eventId: string) => {
    try {
      const { event, text } = await buildMessage(eventId, trigger);
      const log = await sendAndLog({
        phone: event.customer.phone,
        body: text,
        trigger,
        customerId: event.customerId,
        eventId,
        dedupeKey: `${trigger}:${eventId}`,
      });
      if (!log) return void report.skipped++;
      report.sent.push({ trigger, eventId, customer: event.customer.name, status: log.status });
      if (log.status === "FAILED") report.errors.push(`${trigger} ${event.customer.name}: ${log.error}`);
    } catch (e) {
      report.errors.push(`${trigger} ${eventId}: ${e instanceof Error ? e.message : e}`);
    }
  };

  // 1) תזכורת לפני האירוע
  const t1 = tpls.REMINDER_BEFORE;
  if (t1?.active && hour >= t1.sendHour) {
    const events = await prisma.event.findMany({
      where: {
        status: "CONFIRMED",
        autoMessages: true,
        startAt: { gte: addDays(todayStart, 1), lt: addDays(todayStart, t1.offsetDays + 1) },
        messages: { none: { trigger: "REMINDER_BEFORE", status: { in: ["SENT", "MOCK", "PENDING", "TO_SEND", "SKIPPED"] } } },
      },
      select: { id: true },
    });
    for (const e of events) await fire("REMINDER_BEFORE", e.id);
  }

  // 2) תודה וגבייה למחרת
  const t2 = tpls.THANKS_PAYMENT;
  if (t2?.active && hour >= t2.sendHour) {
    // חלון השלמה של יום אחד – אם השרת היה למטה, ההודעה עדיין תצא (אבל לא "אתמול" שבוע אחרי)
    const events = await prisma.event.findMany({
      where: {
        status: "COMPLETED",
        autoMessages: true,
        startAt: { gte: addDays(todayStart, -(t2.offsetDays + 1)), lt: addDays(todayStart, -(t2.offsetDays - 1)) },
        messages: { none: { trigger: "THANKS_PAYMENT", status: { in: ["SENT", "MOCK", "PENDING", "TO_SEND", "SKIPPED"] } } },
      },
      select: { id: true, startAt: true },
    });
    for (const e of events) if (dayDiff(e.startAt, now) >= t2.offsetDays) await fire("THANKS_PAYMENT", e.id);
  }

  // 3) תזכורת תשלום עדינה – X ימים אחרי הודעת התודה, אם עדיין לא שולם במלואו
  const t3 = tpls.PAYMENT_FOLLOWUP;
  if (t3?.active && hour >= t3.sendHour) {
    const logs = await prisma.messageLog.findMany({
      where: {
        trigger: "THANKS_PAYMENT",
        status: { in: ["SENT", "MOCK"] }, // רק אחרי שהודעת התודה באמת נשלחה (בשליחה ידנית: createdAt = זמן הלחיצה)
        createdAt: { lt: new Date(nowMs), gte: addDays(todayStart, -(t3.offsetDays + 7)) },
        event: {
          status: { not: "CANCELLED" },
          autoMessages: true,
          messages: { none: { trigger: "PAYMENT_FOLLOWUP", status: { in: ["SENT", "MOCK", "PENDING", "TO_SEND", "SKIPPED"] } } },
        },
      },
      include: { event: true },
    });
    for (const l of logs) {
      if (!l.event || balanceOf(l.event) <= 0) continue;
      if (dayDiff(l.createdAt, now) < t3.offsetDays) continue;
      await fire("PAYMENT_FOLLOWUP", l.event.id);
    }
  }

  return report;
}
