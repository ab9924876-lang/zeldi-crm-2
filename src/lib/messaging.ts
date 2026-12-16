// שליחת הודעה לאירוע + רישום ביומן (משותף לאוטומציות ולשליחה ידנית)
import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { getSettings } from "./settings";
import { renderTemplate, templateVars } from "./templates";
import { sendWhatsApp, whatsappProvider } from "./whatsapp";

export async function buildMessage(eventId: string, templateKey: string) {
  const [event, tpl, settings] = await Promise.all([
    prisma.event.findUniqueOrThrow({ where: { id: eventId }, include: { customer: true, operator: true } }),
    prisma.messageTemplate.findUnique({ where: { key: templateKey } }),
    getSettings(),
  ]);
  if (!tpl) throw new Error(`תבנית ${templateKey} לא נמצאה`);
  const text = renderTemplate(tpl.body, templateVars({ event, customer: event.customer, settings }));
  return { event, text, template: tpl };
}

/**
 * שולח הודעה ורושם ביומן. אם dedupeKey קיים כבר – לא שולח שוב (מונע כפילויות של טריגר).
 * מחזיר null אם דולג בגלל כפילות.
 */
export async function sendAndLog(opts: {
  phone: string;
  body: string;
  trigger: string;
  customerId?: string | null;
  eventId?: string | null;
  dedupeKey?: string;
}) {
  let logId: string;
  try {
    const log = await prisma.messageLog.create({
      data: {
        phone: opts.phone,
        body: opts.body,
        trigger: opts.trigger,
        customerId: opts.customerId ?? null,
        eventId: opts.eventId ?? null,
        dedupeKey: opts.dedupeKey,
        provider: whatsappProvider(),
        status: "PENDING",
      },
    });
    logId = log.id;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return null; // כבר נשלח
    throw e;
  }

  const r = await sendWhatsApp(opts.phone, opts.body);
  return prisma.messageLog.update({
    where: { id: logId },
    data: {
      provider: r.provider,
      status: r.status,
      providerId: r.providerId,
      error: r.error,
      // כשל של טריגר אוטומטי משחרר את המפתח כדי לנסות שוב בהרצה הבאה
      dedupeKey: r.status === "FAILED" ? null : opts.dedupeKey,
    },
  });
}
