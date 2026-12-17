import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, FileCheck2, Pencil, Plus, Mail, MapPin, Tag } from "lucide-react";
import { prisma } from "@/lib/db";
import { CUSTOMER_KINDS, CUSTOMER_STAGES, TRIGGERS, type TriggerKey } from "@/lib/constants";
import { cn, ils, prettyPhone } from "@/lib/format";
import { fmtDate, fmtDateTime } from "@/lib/dates";
import { balanceOf, debtSince, depositOf } from "@/lib/money";
import { addDocument, toggleDocumentSigned } from "@/app/actions";
import { TopBar } from "@/components/nav";
import { CallWaButtons, Empty, Page, Section } from "@/components/ui";
import { EventHero } from "@/components/event-hero";
import { EventRow } from "@/components/event-row";
import { QuickActions } from "@/components/quick-actions";
import { Submit } from "@/components/submit";

export const dynamic = "force-dynamic";

export default async function CustomerCard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await prisma.customer.findUnique({
    where: { id },
    include: {
      events: { include: { operator: true, payments: true }, orderBy: { startAt: "desc" } },
      documents: { orderBy: { createdAt: "desc" }, include: { event: { select: { startAt: true } } } },
      messages: { orderBy: { createdAt: "desc" }, take: 8 },
    },
  });
  if (!c) notFound();

  // האירוע המרכזי: הקרוב ביותר שלא בוטל; אם אין – האחרון שהיה
  const now = Date.now();
  const active = c.events.filter((e) => e.status !== "CANCELLED");
  const upcoming = active.filter((e) => e.startAt.getTime() >= now - 12 * 3600e3).sort((a, b) => +a.startAt - +b.startAt);
  const main = upcoming[0] ?? active[0] ?? c.events[0];
  const history = c.events.filter((e) => e.id !== main?.id);
  const since = debtSince();
  const totalOpen = active.filter((e) => e.status === "COMPLETED" && e.startAt >= since).reduce((s, e) => s + balanceOf(e), 0);
  const totalPaid = c.events.reduce((s, e) => s + e.paidAmount, 0);
  const stage = CUSTOMER_STAGES[c.stage as keyof typeof CUSTOMER_STAGES];

  return (
    <>
      <TopBar title={c.name} back="/customers" action={<Link href={`/customers/${id}/edit`} className="btn-ghost h-10 px-3"><Pencil className="h-4 w-4" /></Link>} />
      <Page className="max-w-3xl">
        {/* פרטי קשר */}
        <div className="card p-5">
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("chip", stage?.cls)}>{stage?.label}</span>
                <span className="chip bg-zeldi-mist text-zeldi-purple ring-zeldi-line">{CUSTOMER_KINDS[c.kind as keyof typeof CUSTOMER_KINDS]}</span>
              </div>
              {c.contactName && <div className="mt-2 font-semibold">{c.contactName}{c.organization ? ` · ${c.organization}` : ""}</div>}
              <a href={`tel:${c.phone}`} className="mt-1 block font-display text-2xl font-extrabold text-zeldi-purple" dir="ltr" style={{ textAlign: "right" }}>{prettyPhone(c.phone)}</a>
              {c.phone2 && <div className="text-sm text-zeldi-purple/60" dir="ltr" style={{ textAlign: "right" }}>{prettyPhone(c.phone2)}</div>}
            </div>
            <CallWaButtons phone={c.phone} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zeldi-purple/65">
            {c.email && <a href={`mailto:${c.email}`} className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{c.email}</a>}
            {c.city && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{c.city}</span>}
            {c.leadSource && <span className="flex items-center gap-1"><Tag className="h-3.5 w-3.5" />{c.leadSource}</span>}
          </div>
          {c.notes && <p className="mt-3 whitespace-pre-line rounded-2xl bg-zeldi-mist px-4 py-3 text-sm">{c.notes}</p>}
          <div className="mt-4 grid grid-cols-3 divide-x divide-x-reverse divide-zeldi-line rounded-2xl bg-zeldi-mist py-2 text-center">
            <div><div className="font-display text-lg font-extrabold text-zeldi-purple">{active.length}</div><div className="text-[11px] text-zeldi-purple/55">אירועים</div></div>
            <div><div className="font-display text-lg font-extrabold text-zeldi-purple">{ils(totalPaid)}</div><div className="text-[11px] text-zeldi-purple/55">שולם סה״כ</div></div>
            <div><div className={cn("font-display text-lg font-extrabold", totalOpen ? "text-zeldi-mauve" : "text-zeldi-purple")}>{ils(totalOpen)}</div><div className="text-[11px] text-zeldi-purple/55">חוב פתוח</div></div>
          </div>
        </div>

        {/* קוביית האירוע המרכזי */}
        {main ? (
          <div className="space-y-3">
            <EventHero event={main} deposit={depositOf(main.payments)} label={upcoming[0]?.id === main.id ? "האירוע הקרוב" : "האירוע האחרון"} />
            <QuickActions eventId={main.id} balance={balanceOf(main)} />
          </div>
        ) : (
          <Empty href={`/events/new?customerId=${c.id}`} cta="+ אירוע ראשון">עוד אין אירועים ללקוח הזה</Empty>
        )}

        <Section title="היסטוריית אירועים" action={<Link href={`/events/new?customerId=${c.id}`} className="flex items-center gap-1 text-sm font-semibold text-zeldi-mauve"><Plus className="h-4 w-4" />אירוע</Link>}>
          {history.length ? <div className="space-y-2">{history.map((e) => <EventRow key={e.id} e={e} showCustomer={false} />)}</div>
            : <div className="px-1 text-sm text-zeldi-purple/50">אין אירועים נוספים</div>}
        </Section>

        <Section title="מסמכים">
          <div className="card divide-y divide-zeldi-line">
            {c.documents.map((d) => (
              <div key={d.id} className="flex items-center gap-3 p-3">
                {d.signed ? <FileCheck2 className="h-5 w-5 text-emerald-600" /> : <FileText className="h-5 w-5 text-zeldi-purple/50" />}
                <a href={d.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{d.title}</div>
                  <div className="text-xs text-zeldi-purple/50">{d.event ? `לאירוע ${fmtDate(d.event.startAt)} · ` : ""}{d.signed && d.signedAt ? `נחתם ${fmtDate(d.signedAt)}` : "לא חתום"}</div>
                </a>
                <form action={toggleDocumentSigned.bind(null, d.id)}>
                  <button className={cn("chip h-8 px-3", d.signed ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-zeldi-mist text-zeldi-purple ring-zeldi-line")}>{d.signed ? "חתום ✓" : "סמן חתום"}</button>
                </form>
              </div>
            ))}
            <details className="p-3">
              <summary className="cursor-pointer list-none text-sm font-semibold text-zeldi-mauve">+ הוספת מסמך (קישור לדרייב / PDF)</summary>
              <form action={addDocument.bind(null, c.id)} className="mt-3 space-y-2">
                <input name="title" required placeholder="שם המסמך – הסכם / הצעת מחיר" className="input" />
                <input name="url" required type="url" dir="ltr" placeholder="https://…" className="input" />
                <select name="eventId" className="input" defaultValue={main?.id ?? ""}>
                  <option value="">ללא שיוך לאירוע</option>
                  {c.events.map((e) => <option key={e.id} value={e.id}>{fmtDate(e.startAt)} – {e.equipmentDetails ?? e.activityType}</option>)}
                </select>
                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="signed" className="h-4 w-4 accent-zeldi-purple" />המסמך חתום</label>
                <Submit className="w-full">הוספה</Submit>
              </form>
            </details>
          </div>
        </Section>

        {c.messages.length > 0 && (
          <Section title="הודעות אחרונות">
            <div className="card divide-y divide-zeldi-line">
              {c.messages.map((m) => (
                <details key={m.id} className="p-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-sm">
                    <span className="font-semibold">{TRIGGERS[m.trigger as TriggerKey] ?? m.trigger}</span>
                    <span className="text-zeldi-purple/50">{fmtDateTime(m.createdAt)} · {m.status === "FAILED" ? "נכשל" : m.status === "MOCK" ? "בדיקה" : m.status === "TO_SEND" ? "מחכה לשליחה" : m.status === "SKIPPED" ? "דולג" : "נשלח"}</span>
                  </summary>
                  <p className="mt-2 whitespace-pre-line rounded-2xl bg-[#E7FFDB] p-3 text-sm">{m.body}</p>
                </details>
              ))}
            </div>
          </Section>
        )}
      </Page>
    </>
  );
}
