// נתוני דוגמה – תאריכים יחסיים להיום כדי שאפשר יהיה לראות מיד את כל המסכים והאוטומציות
import { PrismaClient } from "@prisma/client";
import { TZDate } from "@date-fns/tz";
import { DEFAULT_TEMPLATES } from "../src/lib/templates";

const prisma = new PrismaClient();
const TZ = "Asia/Jerusalem";
const at = (dayOffset: number, h: number, m = 0) => {
  const n = new TZDate(Date.now(), TZ);
  return new Date(new TZDate(n.getFullYear(), n.getMonth(), n.getDate() + dayOffset, h, m, 0, TZ).getTime());
};

async function main() {
  await prisma.messageLog.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.document.deleteMany();
  await prisma.event.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.operator.deleteMany();
  await prisma.messageTemplate.deleteMany();
  for (const t of DEFAULT_TEMPLATES) await prisma.messageTemplate.create({ data: { ...t } });

  const [noa, shira, tamar] = await Promise.all([
    prisma.operator.create({ data: { name: "נועה", phone: "0521111111", color: "#E0389A" } }),
    prisma.operator.create({ data: { name: "שירה", phone: "0522222222", color: "#2E8FA0" } }),
    prisma.operator.create({ data: { name: "תמר", phone: "0523333333", color: "#F28A3C" } }),
  ]);

  const c = async (data: Parameters<typeof prisma.customer.create>[0]["data"]) => prisma.customer.create({ data });
  const ort = await c({ name: "בי״ס אורט רחובות", kind: "SCHOOL", stage: "CUSTOMER", contactName: "מיכל לוי", organization: "רכזת חברתית", phone: "0541234567", city: "רחובות", leadSource: "המלצה", email: "michal@example.com" });
  const cohen = await c({ name: "משפחת כהן", kind: "PRIVATE", stage: "CUSTOMER", contactName: "רותי כהן", phone: "0527654321", city: "מודיעין", leadSource: "אינסטגרם", notes: "בת מצווה לנויה. אוהבים מוזיקה ים-תיכונית 🎶" });
  const sem = await c({ name: "סמינר בית יעקב", kind: "SEMINAR", stage: "CUSTOMER", contactName: "הגב׳ פרידמן", phone: "0533456789", city: "בני ברק", leadSource: "לקוח חוזר" });
  const matnas = await c({ name: "מתנ״ס גבעת שמואל", kind: "INSTITUTION", stage: "CUSTOMER", contactName: "אורית", phone: "0509988776", city: "גבעת שמואל" });
  const levi = await c({ name: "דנה לוי", kind: "PRIVATE", stage: "CUSTOMER", phone: "0501112233", city: "פתח תקווה" });
  const golan = await c({ name: "תיכון הגולן", kind: "SCHOOL", stage: "CUSTOMER", contactName: "יוסי", phone: "0548877665", city: "קצרין" });
  await c({ name: "אפרת ברק", kind: "PRIVATE", stage: "LEAD", phone: "0526667788", city: "ירושלים", leadSource: "אינסטגרם", notes: "מתעניינת בנעלי קפיצה לבת מצווה במרץ" });
  await c({ name: "בי״ס יסודי הדר", kind: "SCHOOL", stage: "LEAD", contactName: "שרון", phone: "0534445566", city: "הוד השרון", leadSource: "גוגל", notes: "רוצים הצעת מחיר לסדנת תיפוף לכל שכבה ו׳" });

  type EvIn = Parameters<typeof prisma.event.create>[0]["data"];
  const ev = async (data: Omit<EvIn, "customer"> & { customerId: string }, pays: { amount: number; isDeposit?: boolean; method?: string; daysAgo?: number }[] = []) => {
    const paid = pays.reduce((s, p) => s + p.amount, 0);
    const e = await prisma.event.create({ data: { ...data, paidAmount: paid } as EvIn });
    for (const p of pays) await prisma.payment.create({ data: { eventId: e.id, amount: p.amount, isDeposit: !!p.isDeposit, method: p.method ?? "TRANSFER", paidAt: at(-(p.daysAgo ?? 10), 12) } });
    return e;
  };

  // היום
  await ev({ customerId: matnas.id, activityType: "BOUNCY", equipmentDetails: "2 מקפצות ענק + מפעילה, יום כיף חנוכה", participants: 120, startAt: at(0, 16), endAt: at(0, 19), address: "רחוב הגפן 4", city: "גבעת שמואל", siteContactName: "אורית", siteContactPhone: "0509988776", operatorId: tamar.id, status: "CONFIRMED", price: 3200 }, [{ amount: 1000, isDeposit: true }]);
  // בעוד 3 ימים – יקבל תזכורת אוטומטית
  await ev({ customerId: cohen.id, activityType: "JUMP_SHOES", equipmentDetails: "השכרת 40 זוגות נעלי קפיצה כולל משלוח", participants: 40, startAt: at(3, 19, 30), endAt: at(3, 22), address: "אולמי הגן הקסום, דרך החורש 12", city: "מודיעין", siteContactName: "אבי כהן", siteContactPhone: "0528765432", operatorId: noa.id, status: "CONFIRMED", price: 2400, clientNotes: "• מקום פנוי של 6×6 מטר ליד רחבת הריקודים\n• הבנות יגיעו עם גרביים" }, [{ amount: 600, isDeposit: true, method: "BIT" }]);
  await ev({ customerId: ort.id, activityType: "DRUMS", equipmentDetails: "סדנת תיפוף לשכבת ז׳ – 3 סבבים", participants: 180, startAt: at(5, 9), endAt: at(5, 13), address: "רחוב הרצל 120", city: "רחובות", siteContactName: "מיכל לוי", siteContactPhone: "0541234567", operatorId: shira.id, status: "CONFIRMED", price: 4500, paymentDue: "שוטף+30" });
  await ev({ customerId: sem.id, activityType: "ULTRA", equipmentDetails: "הפעלת אולטרה לערב גיבוש", participants: 250, startAt: at(9, 18), address: "רחוב רבי עקיבא 50", city: "בני ברק", operatorId: noa.id, status: "TENTATIVE", price: 5200 });
  await ev({ customerId: golan.id, activityType: "SCHOOL", equipmentDetails: "יום שיא – מקפצות + תיפוף", participants: 300, startAt: at(14, 8, 30), city: "קצרין", status: "TENTATIVE", price: 7800 });
  // אתמול – יקבל תודה וגבייה
  await ev({ customerId: levi.id, activityType: "PRIVATE", equipmentDetails: "הפעלה ליום הולדת 7 + 20 זוגות נעלי קפיצה", participants: 25, startAt: at(-1, 17), address: "רחוב ויצמן 8", city: "פתח תקווה", operatorId: tamar.id, status: "CONFIRMED", price: 1800 }, [{ amount: 500, isDeposit: true, method: "BIT", daysAgo: 20 }]);
  // חובות ישנים
  await ev({ customerId: sem.id, activityType: "DANCE", equipmentDetails: "הרקדה לסמינר – טקס סיום", participants: 200, startAt: at(-12, 19), city: "בני ברק", operatorId: noa.id, status: "COMPLETED", price: 3800 });
  await ev({ customerId: ort.id, activityType: "BOUNCY", equipmentDetails: "3 מקפצות ענק ליום ספורט", participants: 400, startAt: at(-41, 9), city: "רחובות", operatorId: shira.id, status: "COMPLETED", price: 6100, paymentDue: "שוטף+30" }, [{ amount: 2000, isDeposit: true, daysAgo: 50 }]);
  await ev({ customerId: matnas.id, activityType: "DRUMS", equipmentDetails: "סדנת תיפוף לגיל הזהב", participants: 35, startAt: at(-4, 10), city: "גבעת שמואל", operatorId: shira.id, status: "COMPLETED", price: 1500 });
  // שולמו
  await ev({ customerId: cohen.id, activityType: "PRIVATE", equipmentDetails: "הפעלת בר מצווה לאח הגדול", participants: 80, startAt: at(-380, 20), city: "מודיעין", operatorId: noa.id, status: "COMPLETED", price: 3000 }, [{ amount: 3000, daysAgo: 375 }]);
  await ev({ customerId: golan.id, activityType: "ULTRA", equipmentDetails: "אולטרה לטקס פתיחת שנה", participants: 500, startAt: at(-100, 18), city: "קצרין", operatorId: noa.id, status: "COMPLETED", price: 6500 }, [{ amount: 6500, daysAgo: 70 }]);
  await ev({ customerId: levi.id, activityType: "JUMP_SHOES", equipmentDetails: "10 זוגות נעלי קפיצה – איסוף עצמי", participants: 10, startAt: at(6, 11), city: "פתח תקווה", status: "CANCELLED", price: 500 });

  await prisma.document.create({ data: { customerId: cohen.id, title: "הסכם התקשרות – בת מצווה", url: "https://example.com/contract.pdf", signed: true, signedAt: at(-30, 12) } });
  await prisma.document.create({ data: { customerId: ort.id, title: "הצעת מחיר – יום ספורט", url: "https://example.com/quote.pdf" } });
  console.log("✓ seed done");
}

main().finally(() => prisma.$disconnect());
