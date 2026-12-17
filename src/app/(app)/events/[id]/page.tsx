import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Trash2, Receipt } from "lucide-react";
import { prisma } from "@/lib/db";
import { EVENT_STATUS, PAYMENT_METHODS, TRIGGERS, type TriggerKey } from "@/lib/constants";
import { cn, ils, prettyPhone } from "@/lib/format";
import { fmtDate, fmtDateTime, ymd } from "@/lib/dates";
import { balanceOf, depositOf } from "@/lib/money";
import { addPayment, deletePayment, setEventStatus } from "@/app/actions";
import { invoiceProvider } from "@/lib/invoicing";
import { TopBar } from "@/components/nav";
import { CallWaButtons, Page, Section } from "@/components/ui";
import { EventHero } from "@/components/event-hero";
import { QuickActions } from "@/components/quick-actions";
import { Submit } from "@/components/submit";

export const dynamic = "force-dynamic";

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await prisma.event.findUnique({
    where: { id },
    include: { customer: true, operator: true, payments: { orderBy: { paidAt: "asc" } }, messages: { orderBy: { createdAt: "desc" } } },
  });
  if (!e) notFound();
  const balance = balanceOf(e);
  const inv = invoiceProvider();

  return (
    <>
      <TopBar title={e.customer.name} back={`/customers/${e.customerId}`} action={<Link href={`/events/${id}/edit`} className="btn-ghost h-10 px-3"><Pencil className="h-4 w-4" />עריכה</Link>} />
      <Page className="max-w-3xl">
        <div className="card flex items-center justify-between gap-3 p-4">
          <Link href={`/customers/${e.customerId}`} className="min-w-0 flex-1">
            <div className="font-bold">{e.customer.name}</div>
            <div className="text-sm text-zeldi-purple/60" dir="ltr" style={{ textAlign: "right" }}>{prettyPhone(e.customer.phone)}</div>
          </Link>
          <CallWaButtons phone={e.customer.phone} size="sm" />
        </div>

        <EventHero event={e} label="האירוע" deposit={depositOf(e.payments)} />
        <QuickActions eventId={e.id} balance={balance} />

        <Section title="סטטוס">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.entries(EVENT_STATUS).map(([k, s]) => (
              <form key={k} action={setEventStatus.bind(null, e.id, k)}>
                <button className={cn("h-11 w-full rounded-2xl text-sm font-semibold ring-1", e.status === k ? "bg-zeldi-purple text-white ring-zeldi-purple" : "bg-white text-zeldi-purple ring-zeldi-line")}>{s.label}</button>
              </form>
            ))}
          </div>
        </Section>

        <Section title="תשלומים" action={<span className="text-sm text-zeldi-purple/60">שולם {ils(e.paidAmount)} מתוך {ils(e.price)}</span>}>
          <div className="card divide-y divide-zeldi-line">
            <div className="p-4">
              <div className="h-2.5 overflow-hidden rounded-full bg-zeldi-mist">
                <div className="h-full rounded-full bg-hero" style={{ width: `${e.price ? Math.min(100, (e.paidAmount / e.price) * 100) : 0}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span>יתרה לתשלום: <b className={balance ? "text-zeldi-mauve" : "text-emerald-700"}>{ils(balance)}</b></span>
                {e.paymentDue && <span className="text-zeldi-purple/60">{e.paymentDue}</span>}
              </div>
            </div>
            {e.payments.map((p) => (
              <div key={p.id} className="flex items-center gap-3 p-3 text-sm">
                <div className="flex-1">
                  <div className="font-semibold">{ils(p.amount)} · {PAYMENT_METHODS[p.method as keyof typeof PAYMENT_METHODS] ?? p.method}{p.isDeposit && <span className="chip mr-2 bg-violet-50 text-zeldi-purple ring-violet-200">מקדמה</span>}</div>
                  <div className="text-zeldi-purple/50">{fmtDate(p.paidAt)}{p.note ? ` · ${p.note}` : ""}{p.receiptNumber ? ` · קבלה ${p.receiptNumber}` : ""}</div>
                </div>
                <form action={deletePayment.bind(null, p.id)}><button className="grid h-9 w-9 place-items-center rounded-full text-zeldi-purple/40 hover:bg-rose-50 hover:text-rose-600" aria-label="מחיקה"><Trash2 className="h-4 w-4" /></button></form>
              </div>
            ))}
            <details className="p-4">
              <summary className="cursor-pointer list-none font-semibold text-zeldi-mauve">+ רישום תשלום / מקדמה</summary>
              <form action={addPayment.bind(null, e.id)} className="mt-3 grid grid-cols-2 gap-3">
                <input name="amount" type="number" inputMode="numeric" required placeholder="סכום ₪" defaultValue={balance || ""} className="input" />
                <select name="method" className="input">{Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                <input name="paidAt" type="date" defaultValue={ymd(new Date())} className="input" />
                <input name="receiptNumber" placeholder="מס׳ קבלה" className="input" />
                <input name="note" placeholder="הערה" className="input col-span-2" />
                <label className="col-span-2 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="isDeposit" className="h-4 w-4 accent-zeldi-purple" />זו מקדמה</label>
                <Submit className="col-span-2">שמירת תשלום</Submit>
              </form>
            </details>
            <div className="flex items-center gap-2 p-3 text-xs text-zeldi-purple/50">
              <Receipt className="h-4 w-4" />
              {inv ? `הפקת קבלות מחוברת ל-${inv.name}` : "הפקת חשבוניות/קבלות (סאמיט / iCount) – מוכן לחיבור, ראו הגדרות"}
            </div>
          </div>
        </Section>

        {(e.notes || e.clientNotes) && (
          <Section title="דגשים">
            <div className="card space-y-3 p-4 text-sm">
              {e.clientNotes && <div><div className="mb-1 font-semibold text-zeldi-purple">ללקוח</div><p className="whitespace-pre-line">{e.clientNotes}</p></div>}
              {e.notes && <div><div className="mb-1 font-semibold text-zeldi-purple">פנימי</div><p className="whitespace-pre-line">{e.notes}</p></div>}
            </div>
          </Section>
        )}

        <Section title="הודעות וואטסאפ" action={!e.autoMessages && <span className="chip bg-gray-100 text-gray-500 ring-gray-200">אוטומציות כבויות</span>}>
          {e.messages.length ? (
            <div className="card divide-y divide-zeldi-line">
              {e.messages.map((m) => (
                <details key={m.id} className="p-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-sm">
                    <span className="font-semibold">{TRIGGERS[m.trigger as TriggerKey] ?? m.trigger}</span>
                    <span className="text-zeldi-purple/50">{fmtDateTime(m.createdAt)} · {m.status === "FAILED" ? `נכשל ${m.error ?? ""}` : m.status === "MOCK" ? "בדיקה" : m.status === "TO_SEND" ? "מחכה לשליחה בדף הבית" : m.status === "SKIPPED" ? "דולג" : "נשלח"}</span>
                  </summary>
                  <p className="mt-2 whitespace-pre-line rounded-2xl bg-[#E7FFDB] p-3 text-sm">{m.body}</p>
                </details>
              ))}
            </div>
          ) : <div className="px-1 text-sm text-zeldi-purple/50">עוד לא נשלחו הודעות לאירוע הזה</div>}
        </Section>
      </Page>
    </>
  );
}
