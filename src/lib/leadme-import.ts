// ייבוא מלידמי – הלוגיקה המשותפת (סקריפט + העלאת קובץ בהגדרות).
// הכללים מפורטים ב-scripts/import-leadme.ts
import type { Prisma, PrismaClient } from "@prisma/client";
import { TZDate } from "@date-fns/tz";

const NL = String.fromCharCode(10);

export type Deal = { leadId: string; dealId: string; date: string; name: string; phone: string; amount: number; paid: string; note: string; docs: string; campaign: string };
export type Meeting = { mid: string; lcId: string; name: string; title: string; time: string; dur: string; location: string; note: string; statusText: string; done: string };
export type Lead = { id: string; business: string; contact: string; phone: string; campaign: string; source: string; status: string; desc: string };

export type LeadmeExport = { deals: Deal[]; meetings: Meeting[]; leads: Lead[] };

export async function importLeadme(data: LeadmeExport, prisma: PrismaClient | null) {
  const TAG = "[לידמי";
  const SALES = /מכירות/;
  const TEST = /בדיקות/;

  const clean = (s?: string | null) => (s ?? "").replace(/\s+/g, " ").trim();
  const normPhone = (raw?: string) => {
    let d = (raw ?? "").replace(/\D/g, "");
    if (d.startsWith("00972")) d = d.slice(5);
    else if (d.startsWith("972")) d = d.slice(3);
    if (d && !d.startsWith("0") && (d.length === 8 || d.length === 9)) d = "0" + d;
    return d.length >= 9 && d.length <= 10 ? d : "";
  };
  // "640896 - תיכון בית יעקב" / "תיכון בית יעקב 640896" → "תיכון בית יעקב"
  const normOrg = (s: string) =>
    clean(s).replace(/^\d{4,7}\s*-\s*/, "").replace(/\s*-?\s*(סמל מוסד|ס\.?מ\.?|ע"ר)?\s*\d{5,9}\s*$/, "").replace(/["״׳']/g, "").trim();

  function kindOf(name: string): string {
    if (/סמינר|מכון בית יעקב|מכללה/.test(name)) return "SEMINAR";
    if (/בי"ס|בי״ס|בית ספר|בית הספר|תיכון|ת"ת|ת״ת|תלמוד תורה|אולפנ|ישיב|חיידר|בית יעקב|גן /.test(name)) return "SCHOOL";
    if (/עירי|מועצה|מתנ"ס|מתנ״ס|מתנס|רשות|קהיל/.test(name)) return "COMMUNITY";
    if (/עמות|ארגון|מוסד|מרכז|ע"ר|ע״ר|רשת/.test(name)) return "INSTITUTION";
    if (/בע"מ|בע״מ|חברת|חברה/.test(name)) return "COMPANY";
    return "PRIVATE";
  }

  function activityOf(title: string): string {
    if (/השכר/.test(title) && /נעל/.test(title)) return "JUMP_SHOES";
    if (/מקפצ/.test(title)) return "BOUNCY";
    if (/אולטר/.test(title)) return "ULTRA";
    if (/תיפוף|תופים/.test(title)) return "DRUMS";
    if (/סמינר/.test(title)) return "SEMINAR";
    if (/הרקד|ריקוד/.test(title)) return "DANCE";
    if (/בת מצו|בר מצו|חתונ|יום הולדת|פרטי/.test(title)) return "PRIVATE";
    return "OTHER";
  }

  const ilDate = (s: string) => {
    // "2026-12-21 08:30:00" או "2026-12-21" – שעון ישראל
    const [d, t = "10:00:00"] = s.split(" ");
    const [y, m, dd] = d.split("-").map(Number);
    const [hh, mm] = t.split(":").map(Number);
    return new Date(new TZDate(y, m - 1, dd, hh || 0, mm || 0, 0, "Asia/Jerusalem").getTime());
  };
  const DAY = 86400000;

  // ───────────── לקוחות ─────────────
  const leadsById = new Map(data.leads.map((l) => [l.id, l]));
  type Cust = { key: string; name: string; organization: string | null; contactName: string | null; phone: string; phone2: string | null; kind: string; city: string | null; leadSource: string | null; notes: string[]; leadIds: string[] };
  const customers = new Map<string, Cust>();
  const custOfLead = new Map<string, Cust>();

  for (const l of data.leads) {
    if (TEST.test(l.campaign)) continue;
    const org = normOrg(l.business);
    const phone = normPhone(l.phone);
    const key = org ? `org:${org}` : phone ? `tel:${phone}` : `lead:${l.id}`;
    let c = customers.get(key);
    const contact = clean(l.contact) || null;
    if (!c) {
      c = {
        key,
        name: org || contact || clean(l.phone) || `לקוח מלידמי ${l.id}`,
        organization: org || null,
        contactName: org ? contact : null,
        phone: phone || clean(l.phone),
        phone2: null,
        kind: kindOf(`${org} ${contact ?? ""}`),
        city: null,
        leadSource: clean(l.source.replace(/^ספק\s*/, "").replace(/["]/g, "")) || null,
        notes: [],
        leadIds: [],
      };
      customers.set(key, c);
    } else if (phone && phone !== normPhone(c.phone) && !c.phone2) {
      c.phone2 = phone; // איש קשר נוסף באותו מוסד
      if (contact && contact !== c.contactName) c.notes.push(`איש קשר נוסף: ${contact} ${phone}`);
    }
    if (l.desc) c.notes.push(clean(l.desc).slice(0, 500));
    c.leadIds.push(l.id);
    custOfLead.set(l.id, c);
  }

  // ───────────── אירועים ─────────────
  type Ev = { cust: Cust; startAt: Date; endAt: Date | null; activityType: string; equipmentDetails: string; participants: number | null; city: string | null; address: string | null; status: string; notes: string; price: number; paid: number; dealNotes: string[]; payments: { amount: number; paidAt: Date; note: string }[]; ref: string };
  const events: Ev[] = [];
  const now = Date.now();
  let skippedMeetings = 0;

  for (const m of data.meetings) {
    const c = custOfLead.get(m.lcId);
    const lead = leadsById.get(m.lcId);
    if (!c || !lead || !SALES.test(lead.campaign) || !m.time) { skippedMeetings++; continue; }
    const startAt = ilDate(m.time);
    const [dh, dm] = (m.dur || "01:00").split(":").map(Number);
    const durMin = Math.min((dh || 0) * 60 + (dm || 0), 12 * 60) || 60;
    const loc = clean(m.location).replace(/^,\s*/, "");
    const parts = loc.split(",").map(clean).filter(Boolean);
    const city = parts.length ? parts[parts.length - 1] : null;
    if (city && !c.city) c.city = city;
    const pm = `${m.note} ${m.title}`.match(/(\d{2,4})\s*(משתתפ|זוגות|ילד|בנות|תלמיד)/);
    const cancelled = m.done === "2" || /בוטל/.test(m.statusText);
    events.push({
      cust: c,
      startAt,
      endAt: new Date(startAt.getTime() + durMin * 60000),
      activityType: activityOf(m.title),
      equipmentDetails: clean(m.title) || "אירוע",
      participants: pm ? Number(pm[1]) : null,
      city,
      address: parts.length > 1 ? parts.slice(0, -1).join(", ") : null,
      status: cancelled ? "CANCELLED" : startAt.getTime() < now ? "COMPLETED" : "CONFIRMED",
      notes: clean(m.note),
      price: 0,
      paid: 0,
      dealNotes: [],
      payments: [],
      ref: `${TAG} פגישה ${m.mid}]`,
    });
  }

  // ───────────── עסקאות ─────────────
  const deals = data.deals.filter((d) => !TEST.test(d.campaign) && d.amount > 0);
  // כפילויות: אותו לקוח + אותו סכום + עד 45 יום
  const dups = new Set<string>();
  const byCust = new Map<Cust, Deal[]>();
  for (const d of deals) {
    const c = custOfLead.get(d.leadId);
    if (!c) continue;
    byCust.set(c, [...(byCust.get(c) ?? []), d]);
  }
  for (const list of byCust.values()) {
    list.sort((a, b) => a.date.localeCompare(b.date));
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (dups.has(a.dealId) || dups.has(b.dealId)) continue;
        if (Math.abs(a.amount - b.amount) > 1) continue;
        if ((ilDate(b.date).getTime() - ilDate(a.date).getTime()) / DAY > 45) break;
        // שתיהן שולמו → כנראה שני אירועים אמיתיים, לא נוגעים
        if (a.paid === "שולם" && b.paid === "שולם") continue;
        // שתיהן לא שולמו → כפילות רק אם אחת "חשבון עסקה" והשנייה חשבונית/קבלה
        if (a.paid !== "שולם" && b.paid !== "שולם" && a.docs === b.docs) continue;
        // מוותרים על זו שלא שולמה
        const drop = b.paid === "שולם" ? a : b;
        dups.add(drop.dealId);
      }
    }
  }

  let unmatchedDeals = 0, noCustomer = 0;
  const used = new Set<Ev>();
  for (const d of deals) {
    if (dups.has(d.dealId)) continue;
    const c = custOfLead.get(d.leadId);
    if (!c) { noCustomer++; continue; }
    const when = ilDate(d.date);
    // האירוע הקרוב ביותר של אותו לקוח שעוד לא קיבל עסקה
    let best: Ev | null = null, bestDiff = Infinity;
    for (const e of events) {
      if (e.cust !== c || used.has(e) || e.status === "CANCELLED") continue;
      const diff = Math.abs(e.startAt.getTime() - when.getTime()) / DAY;
      if (diff <= 120 && diff < bestDiff) { best = e; bestDiff = diff; }
    }
    if (!best) {
      unmatchedDeals++;
      best = {
        cust: c, startAt: when, endAt: null, activityType: activityOf(`${d.note}`), equipmentDetails: clean(d.note).slice(0, 120) || "עסקה מלידמי",
        participants: null, city: c.city, address: null, status: when.getTime() < now ? "COMPLETED" : "CONFIRMED", notes: "", price: 0, paid: 0,
        dealNotes: [], payments: [], ref: `${TAG} עסקה ${d.dealId}]`,
      };
      events.push(best);
    }
    used.add(best);
    const amount = Math.round(d.amount);
    best.price += amount;
    best.dealNotes.push(`עסקה ${d.dealId} מ-${d.date}: ₪${amount} – ${d.paid}${d.docs ? ` (${d.docs})` : ""}${d.note ? ` – ${clean(d.note)}` : ""}`);
    if (d.paid === "שולם") best.payments.push({ amount, paidAt: when, note: `יובא מלידמי (עסקה ${d.dealId})` });
    if (d.paid === "תשלום חלקי") best.dealNotes.push("שולם חלקית בלידמי – הסכום ששולם לא ידוע, לבדוק");
  }

  const ils = (n: number) => "₪" + Math.round(n).toLocaleString("he-IL");
  const cutoff = new Date(); cutoff.setMonth(cutoff.getMonth() - 18);
  const paidOf = (e: Ev) => e.payments.reduce((x, p) => x + p.amount, 0);
  const withDebt = events.filter((e) => e.status === "COMPLETED" && e.price > paidOf(e));
  const debt = (list: Ev[]) => list.reduce((s, e) => s + e.price - paidOf(e), 0);
  const recent = withDebt.filter((e) => e.startAt >= cutoff);
  const summary = {
    customers: customers.size,
    events: events.length,
    eventsFromDeals: unmatchedDeals,
    deals: deals.length,
    duplicates: dups.size,
    totalPaid: ils(events.reduce((s, e) => s + paidOf(e), 0)),
    debtAll: ils(debt(withDebt)),
    debtRecent: ils(debt(recent)),
    debtRecentCount: recent.length,
  };

  if (!prisma) return { summary, written: 0 };

  // מוחקים רק מה שיובא בעבר מלידמי (אירועים ותשלומים נמחקים איתם)
  const old = await prisma.customer.findMany({ where: { notes: { contains: TAG } }, select: { id: true } });
  if (old.length) await prisma.customer.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });

  // כתיבה מרוכזת (מהירה גם בשרת באינטרנט)
  const id = () => "lm" + crypto.randomUUID().replace(/-/g, "").slice(0, 23);
  const custRows: Prisma.CustomerCreateManyInput[] = [];
  const eventRows: Prisma.EventCreateManyInput[] = [];
  const payRows: Prisma.PaymentCreateManyInput[] = [];
  for (const c of customers.values()) {
    const cid = id();
    const evs = events.filter((e) => e.cust === c);
    custRows.push({
      id: cid, name: c.name, organization: c.organization, contactName: c.contactName, phone: c.phone || "", phone2: c.phone2,
      kind: c.kind, city: c.city, leadSource: c.leadSource, stage: evs.some((e) => e.status !== "CANCELLED") ? "CUSTOMER" : "LEAD",
      notes: [`${TAG} ${c.leadIds.join(",")}]`, ...[...new Set(c.notes)]].join(NL).slice(0, 4000),
    });
    for (const e of evs) {
      const eid = id();
      eventRows.push({
        id: eid, customerId: cid, startAt: e.startAt, endAt: e.endAt, activityType: e.activityType, equipmentDetails: e.equipmentDetails,
        participants: e.participants, city: e.city, address: e.address, status: e.status, price: e.price,
        paidAmount: e.payments.reduce((x, pp) => x + pp.amount, 0),
        autoMessages: false, // לא שולחים הודעות אוטומטיות על אירועים ישנים מלידמי
        notes: [e.ref, e.notes, ...e.dealNotes].filter(Boolean).join(NL).slice(0, 4000),
      });
      for (const pp of e.payments) payRows.push({ id: id(), eventId: eid, amount: pp.amount, paidAt: pp.paidAt, method: "TRANSFER", note: pp.note });
    }
  }
  const chunk = <T,>(a: T[], n = 300) => Array.from({ length: Math.ceil(a.length / n) }, (_, k) => a.slice(k * n, k * n + n));
  for (const part of chunk(custRows)) await prisma.customer.createMany({ data: part });
  for (const part of chunk(eventRows)) await prisma.event.createMany({ data: part });
  for (const part of chunk(payRows)) await prisma.payment.createMany({ data: part });
  return { summary, written: custRows.length };
}
