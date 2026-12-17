// הורדה לאקסל: לקוחות, אירועים וחובות פתוחים.
// הקובץ הוא CSV עם סימון UTF-8 בהתחלה, כדי שאקסל יפתח אותו עם עברית תקינה.
// הכניסה מוגנת ב-middleware, כמו כל שאר המערכת.
import { prisma } from "@/lib/db";
import { ACTIVITY_TYPES, CUSTOMER_KINDS, CUSTOMER_STAGES, EVENT_STATUS, PAYMENT_STATUS } from "@/lib/constants";
import { dayDiff, hm, ymd } from "@/lib/dates";
import { balanceOf, debtSince, paymentStatusOf } from "@/lib/money";
import { prettyPhone } from "@/lib/format";

// טלפון עם מקפים, כדי שאקסל לא יוריד את ה-0 שבהתחלה
const tel = (p: string | null | undefined) => (p ? prettyPhone(p) : "");

export const dynamic = "force-dynamic";

type Cell = string | number | null | undefined;

function cell(v: Cell): string {
  if (v === null || v === undefined) return "";
  let s = String(v);
  // מונע מאקסל להריץ טקסט שמתחיל ב-= + - @ כנוסחה
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function csv(header: string[], rows: Cell[][]): string {
  return "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

const label = <T extends Record<string, unknown>>(map: T, k: string): string => {
  const v = map[k as keyof T] as unknown;
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && "label" in v) return String((v as { label: string }).label);
  return k;
};

async function customers() {
  const list = await prisma.customer.findMany({
    orderBy: { name: "asc" },
    include: { events: { select: { startAt: true, price: true, paidAmount: true, status: true }, orderBy: { startAt: "desc" } } },
  });
  return csv(
    ["שם", "סטטוס", "סוג", "מוסד / ארגון", "איש קשר", "טלפון", "טלפון נוסף", "מייל", "עיר", "מקור הגעה", "מספר אירועים", "אירוע אחרון", "יתרה פתוחה ₪", "הערות", "נוצר בתאריך"],
    list.map((c) => {
      const open = c.events.filter((e) => e.status !== "CANCELLED").reduce((s, e) => s + balanceOf(e), 0);
      return [
        c.name, label(CUSTOMER_STAGES, c.stage), label(CUSTOMER_KINDS, c.kind), c.organization, c.contactName,
        tel(c.phone), tel(c.phone2), c.email, c.city, c.leadSource, c.events.length,
        c.events[0] ? ymd(c.events[0].startAt) : "", open, c.notes, ymd(c.createdAt),
      ];
    }),
  );
}

async function events() {
  const list = await prisma.event.findMany({ orderBy: { startAt: "desc" }, include: { customer: true, operator: true } });
  return csv(
    ["תאריך", "שעה", "לקוח", "טלפון", "סוג הפעלה", "פירוט", "משתתפים", "עיר", "כתובת", "מפעיל/ה", "סטטוס", "מחיר ₪", "שולם ₪", "יתרה ₪", "מצב תשלום", "תנאי תשלום", "הערות"],
    list.map((e) => [
      ymd(e.startAt), hm(e.startAt), e.customer.name, tel(e.customer.phone), label(ACTIVITY_TYPES, e.activityType),
      e.equipmentDetails, e.participants, e.city, e.address, e.operator?.name, label(EVENT_STATUS, e.status),
      e.price, e.paidAmount, balanceOf(e), label(PAYMENT_STATUS, paymentStatusOf(e)), e.paymentDue, e.notes,
    ]),
  );
}

async function debts() {
  // אותו חישוב כמו במסך "גבייה וחובות"
  const list = await prisma.event.findMany({
    where: { status: "COMPLETED", paidAmount: { lt: prisma.event.fields.price }, startAt: { gte: debtSince() } },
    orderBy: { startAt: "asc" },
    include: { customer: true },
  });
  const now = new Date();
  return csv(
    ["לקוח", "איש קשר", "טלפון", "תאריך האירוע", "ימים מאז האירוע", "סוג הפעלה", "פירוט", "מחיר ₪", "שולם ₪", "יתרה לגבייה ₪", "תנאי תשלום"],
    list.map((e) => [
      e.customer.name, e.customer.contactName, tel(e.customer.phone), ymd(e.startAt), dayDiff(e.startAt, now),
      label(ACTIVITY_TYPES, e.activityType), e.equipmentDetails, e.price, e.paidAmount, balanceOf(e), e.paymentDue,
    ]),
  );
}

const KINDS = {
  customers: { name: "לקוחות", build: customers },
  events: { name: "אירועים", build: events },
  debts: { name: "חובות", build: debts },
} as const;

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const k = KINDS[kind as keyof typeof KINDS];
  if (!k) return new Response("Not found", { status: 404 });
  const body = await k.build();
  const file = `זלדי-${k.name}-${ymd(new Date())}.csv`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="zeldi-${kind}.csv"; filename*=UTF-8''${encodeURIComponent(file)}`,
      "Cache-Control": "no-store",
    },
  });
}
