"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { AUTH_COOKIE, sessionToken } from "@/lib/auth";
import { fromILInput, ymd } from "@/lib/dates";
import { recalcPaid } from "@/lib/money";
import { buildMessage, sendAndLog } from "@/lib/messaging";
import { whatsappProvider } from "@/lib/whatsapp";
import { importLeadme, type LeadmeExport } from "@/lib/leadme-import";
import { runAutomations } from "@/lib/automations";
import { SETTING_DEFAULTS, type SettingKey } from "@/lib/settings";

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
};
const int = (f: FormData, k: string) => {
  const v = str(f, k);
  if (v == null) return null;
  const n = Math.round(Number(v.replace(/[^\d.-]/g, "")));
  return Number.isFinite(n) ? n : null;
};
const refresh = () => revalidatePath("/", "layout");

/* ---------------- כניסה ---------------- */

export async function login(_: unknown, f: FormData) {
  if (str(f, "password") !== process.env.ADMIN_PASSWORD) return { error: "סיסמה שגויה" };
  (await cookies()).set(AUTH_COOKIE, await sessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 90,
    path: "/",
  });
  const next = str(f, "next");
  redirect(next && next.startsWith("/") ? next : "/");
}

export async function logout() {
  (await cookies()).delete(AUTH_COOKIE);
  redirect("/login");
}

/* ---------------- לקוחות ---------------- */

function customerData(f: FormData) {
  const name = str(f, "name");
  const phone = str(f, "phone");
  if (!name || !phone) throw new Error("שם וטלפון הם שדות חובה");
  return {
    name,
    phone,
    stage: str(f, "stage") ?? "LEAD",
    kind: str(f, "kind") ?? "PRIVATE",
    organization: str(f, "organization"),
    contactName: str(f, "contactName"),
    phone2: str(f, "phone2"),
    email: str(f, "email"),
    city: str(f, "city"),
    leadSource: str(f, "leadSource"),
    notes: str(f, "notes"),
    tags: str(f, "tags"),
  };
}

export async function createCustomer(f: FormData) {
  const c = await prisma.customer.create({ data: customerData(f) });
  refresh();
  redirect(`/customers/${c.id}`);
}

export async function updateCustomer(id: string, f: FormData) {
  await prisma.customer.update({ where: { id }, data: customerData(f) });
  refresh();
  redirect(`/customers/${id}`);
}

export async function deleteCustomer(id: string) {
  await prisma.customer.delete({ where: { id } });
  refresh();
  redirect("/customers");
}

export async function setCustomerStage(id: string, stage: string) {
  await prisma.customer.update({ where: { id }, data: { stage } });
  refresh();
}

/* ---------------- אירועים ---------------- */

function eventData(f: FormData) {
  const date = str(f, "date");
  if (!date) throw new Error("חסר תאריך");
  const start = str(f, "startTime") ?? "09:00";
  const end = str(f, "endTime");
  return {
    activityType: str(f, "activityType") ?? "OTHER",
    equipmentDetails: str(f, "equipmentDetails"),
    participants: int(f, "participants"),
    startAt: fromILInput(date, start),
    endAt: end ? fromILInput(date, end) : null,
    address: str(f, "address"),
    city: str(f, "city"),
    siteContactName: str(f, "siteContactName"),
    siteContactPhone: str(f, "siteContactPhone"),
    operatorId: str(f, "operatorId"),
    status: str(f, "status") ?? "TENTATIVE",
    price: int(f, "price") ?? 0,
    paymentDue: str(f, "paymentDue"),
    notes: str(f, "notes"),
    clientNotes: str(f, "clientNotes"),
    autoMessages: f.get("autoMessages") === "on",
  };
}

export async function createEvent(f: FormData) {
  let customerId = str(f, "customerId");
  if (!customerId) {
    // יצירת לקוח חדש מהטופס (זרימה מהירה במובייל)
    const name = str(f, "newCustomerName");
    const phone = str(f, "newCustomerPhone");
    if (!name || !phone) throw new Error("יש לבחור לקוח או למלא שם וטלפון ללקוח חדש");
    const c = await prisma.customer.create({ data: { name, phone, stage: "CUSTOMER", kind: str(f, "newCustomerKind") ?? "PRIVATE" } });
    customerId = c.id;
  }
  const data = eventData(f);
  const deposit = int(f, "deposit");
  const ev = await prisma.event.create({ data: { ...data, customerId } });
  if (deposit && deposit > 0) {
    await prisma.payment.create({ data: { eventId: ev.id, amount: deposit, isDeposit: true, method: str(f, "depositMethod") ?? "TRANSFER" } });
    await recalcPaid(ev.id);
  }
  // ליד שסגר אירוע הופך ללקוח
  if (data.status === "CONFIRMED") await prisma.customer.updateMany({ where: { id: customerId, stage: "LEAD" }, data: { stage: "CUSTOMER" } });
  refresh();
  redirect(`/events/${ev.id}`);
}

export async function updateEvent(id: string, f: FormData) {
  const data = eventData(f);
  const ev = await prisma.event.update({ where: { id }, data });
  if (data.status === "CONFIRMED") await prisma.customer.updateMany({ where: { id: ev.customerId, stage: "LEAD" }, data: { stage: "CUSTOMER" } });
  refresh();
  redirect(`/events/${id}`);
}

export async function setEventStatus(id: string, status: string) {
  const ev = await prisma.event.update({ where: { id }, data: { status } });
  if (status === "CONFIRMED") await prisma.customer.updateMany({ where: { id: ev.customerId, stage: "LEAD" }, data: { stage: "CUSTOMER" } });
  refresh();
}

export async function deleteEvent(id: string) {
  const ev = await prisma.event.delete({ where: { id } });
  refresh();
  redirect(`/customers/${ev.customerId}`);
}

/** שכפול אירוע – אותם פרטים, תאריך חדש (ברירת מחדל: שבוע אחרי), סטטוס שריון זמני, בלי תשלומים */
export async function duplicateEvent(id: string, newDate?: string) {
  const e = await prisma.event.findUniqueOrThrow({ where: { id } });
  const shift = newDate
    ? fromILInput(newDate, "00:00").getTime() - fromILInput(ymd(e.startAt), "00:00").getTime()
    : 7 * 86400000;
  const copy = await prisma.event.create({
    data: {
      customerId: e.customerId,
      activityType: e.activityType,
      equipmentDetails: e.equipmentDetails,
      participants: e.participants,
      startAt: new Date(e.startAt.getTime() + shift),
      endAt: e.endAt ? new Date(e.endAt.getTime() + shift) : null,
      address: e.address,
      city: e.city,
      siteContactName: e.siteContactName,
      siteContactPhone: e.siteContactPhone,
      operatorId: e.operatorId,
      status: "TENTATIVE",
      price: e.price,
      paymentDue: e.paymentDue,
      notes: e.notes,
      clientNotes: e.clientNotes,
      autoMessages: e.autoMessages,
    },
  });
  refresh();
  redirect(`/events/${copy.id}/edit?duplicated=1`);
}

/* ---------------- תשלומים ---------------- */

/** "סמן כשולם" – רושם תשלום על כל היתרה */
export async function markPaid(eventId: string, method = "TRANSFER") {
  const e = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
  const balance = e.price - e.paidAmount;
  if (balance > 0) {
    await prisma.payment.create({ data: { eventId, amount: balance, method, note: "סומן כשולם" } });
    await recalcPaid(eventId);
  }
  refresh();
}

export async function addPayment(eventId: string, f: FormData) {
  const amount = int(f, "amount");
  if (!amount) throw new Error("סכום לא תקין");
  const date = str(f, "paidAt");
  await prisma.payment.create({
    data: {
      eventId,
      amount,
      isDeposit: f.get("isDeposit") === "on",
      method: str(f, "method") ?? "TRANSFER",
      paidAt: date ? fromILInput(date, "12:00") : new Date(),
      note: str(f, "note"),
      receiptNumber: str(f, "receiptNumber"),
    },
  });
  await recalcPaid(eventId);
  refresh();
}

export async function deletePayment(id: string) {
  const p = await prisma.payment.delete({ where: { id } });
  await recalcPaid(p.eventId);
  refresh();
}

/* ---------------- וואטסאפ ---------------- */

export async function previewMessage(eventId: string, templateKey: string) {
  const { text, event } = await buildMessage(eventId, templateKey);
  const p = whatsappProvider();
  return { text, phone: event.customer.phone, autoSend: p === "greenapi" || p === "cloud" };
}

/** הודעה מהרשימה "לשליחה היום" נפתחה בוואטסאפ – מסמנים כנשלחה (הזמן נשמר כזמן השליחה) */
export async function markMessageSent(id: string) {
  await prisma.messageLog.updateMany({ where: { id, status: "TO_SEND" }, data: { status: "SENT", createdAt: new Date() } });
  refresh();
}

/** דילוג על הודעה מהרשימה – לא תישלח ולא תיווצר שוב */
export async function skipMessage(id: string) {
  await prisma.messageLog.updateMany({ where: { id, status: "TO_SEND" }, data: { status: "SKIPPED" } });
  refresh();
}

/** נשלחה ידנית מכרטיס האירוע דרך וואטסאפ – רק רושמים ביומן */
export async function logManualSent(eventId: string, text: string) {
  const e = await prisma.event.findUniqueOrThrow({ where: { id: eventId }, include: { customer: true } });
  await prisma.messageLog.create({
    data: { phone: e.customer.phone, body: text, trigger: "MANUAL", customerId: e.customerId, eventId, provider: "manual", status: "SENT" },
  });
  refresh();
}

export async function sendManualMessage(eventId: string, text: string) {
  const e = await prisma.event.findUniqueOrThrow({ where: { id: eventId }, include: { customer: true } });
  const log = await sendAndLog({ phone: e.customer.phone, body: text, trigger: "MANUAL", customerId: e.customerId, eventId });
  refresh();
  return { status: log?.status, error: log?.error };
}

/* ---------------- ייבוא מלידמי ---------------- */

export async function importLeadmeAction(text: string, execute: boolean) {
  let data: LeadmeExport;
  try {
    data = JSON.parse(text);
    if (!Array.isArray(data.deals) || !Array.isArray(data.meetings) || !Array.isArray(data.leads)) throw new Error();
  } catch {
    return { error: "זה לא קובץ הייצוא של לידמי" };
  }
  const r = await importLeadme(data, execute ? prisma : null);
  if (execute) refresh();
  return r;
}

/* ---------------- תבניות, הגדרות, אוטומציות ---------------- */

export async function updateTemplate(key: string, f: FormData) {
  await prisma.messageTemplate.update({
    where: { key },
    data: {
      body: str(f, "body") ?? "",
      active: f.get("active") === "on",
      sendHour: Math.min(23, Math.max(0, int(f, "sendHour") ?? 10)),
      offsetDays: Math.max(0, int(f, "offsetDays") ?? 0),
    },
  });
  refresh();
}

export async function updateSettings(f: FormData) {
  for (const key of Object.keys(SETTING_DEFAULTS) as SettingKey[]) {
    const v = f.get(key);
    if (typeof v === "string") await prisma.setting.upsert({ where: { key }, update: { value: v }, create: { key, value: v } });
  }
  refresh();
}

export async function runAutomationsNow() {
  const r = await runAutomations();
  refresh();
  return r;
}

/* ---------------- מפעילות ---------------- */

export async function saveOperator(f: FormData) {
  const id = str(f, "id");
  const data = { name: str(f, "name") ?? "", phone: str(f, "phone"), color: str(f, "color") ?? "#AC5081", active: f.get("active") !== "off" };
  if (!data.name) throw new Error("חסר שם");
  if (id) await prisma.operator.update({ where: { id }, data });
  else await prisma.operator.create({ data });
  refresh();
}

export async function toggleOperator(id: string) {
  const o = await prisma.operator.findUniqueOrThrow({ where: { id } });
  await prisma.operator.update({ where: { id }, data: { active: !o.active } });
  refresh();
}

/* ---------------- מסמכים ---------------- */

export async function addDocument(customerId: string, f: FormData) {
  const title = str(f, "title");
  const url = str(f, "url");
  if (!title || !url) throw new Error("חסר שם או קישור");
  await prisma.document.create({
    data: { customerId, title, url, eventId: str(f, "eventId"), signed: f.get("signed") === "on", signedAt: f.get("signed") === "on" ? new Date() : null },
  });
  refresh();
}

export async function toggleDocumentSigned(id: string) {
  const d = await prisma.document.findUniqueOrThrow({ where: { id } });
  await prisma.document.update({ where: { id }, data: { signed: !d.signed, signedAt: d.signed ? null : new Date() } });
  refresh();
}

export async function deleteDocument(id: string) {
  await prisma.document.delete({ where: { id } });
  refresh();
}
