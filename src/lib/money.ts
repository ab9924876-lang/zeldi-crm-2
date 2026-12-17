import type { PaymentStatus } from "./constants";
import { prisma } from "./db";

export function paymentStatusOf(e: { price: number; paidAmount: number }): PaymentStatus {
  if (e.price <= 0) return e.paidAmount > 0 ? "PAID" : "NONE";
  if (e.paidAmount >= e.price) return "PAID";
  if (e.paidAmount > 0) return "PARTIAL";
  return "UNPAID";
}

export const balanceOf = (e: { price: number; paidAmount: number }) => Math.max(0, e.price - e.paidAmount);

/** מחשב מחדש את paidAmount של אירוע מתוך טבלת התשלומים */
export async function recalcPaid(eventId: string) {
  const agg = await prisma.payment.aggregate({ where: { eventId }, _sum: { amount: true } });
  await prisma.event.update({ where: { id: eventId }, data: { paidAmount: agg._sum.amount ?? 0 } });
}

export function depositOf(payments: { amount: number; isDeposit: boolean }[]) {
  return payments.filter((p) => p.isDeposit).reduce((s, p) => s + p.amount, 0);
}

/** חובות נספרים רק מהשנה וחצי האחרונה (חובות ישנים יותר מלידמי לא אמינים) */
export const DEBT_MONTHS = 18;
export function debtSince(now: Date = new Date()) {
  const d = new Date(now);
  d.setMonth(d.getMonth() - DEBT_MONTHS);
  return d;
}
