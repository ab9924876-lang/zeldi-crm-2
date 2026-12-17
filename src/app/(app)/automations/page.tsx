import { prisma } from "@/lib/db";
import { TRIGGERS, type TriggerKey } from "@/lib/constants";
import { fmtDateTime } from "@/lib/dates";
import { cn } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { ensureTemplates, TEMPLATE_VARIABLES, templateVars } from "@/lib/templates";
import { whatsappProvider } from "@/lib/whatsapp";
import { TopBar } from "@/components/nav";
import { Page, Section } from "@/components/ui";
import { TemplateEditor } from "@/components/template-editor";
import { RunAutomations } from "@/components/run-automations";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "הודעות ואוטומציות" };

const ORDER = ["REMINDER_BEFORE", "THANKS_PAYMENT", "PAYMENT_FOLLOWUP", "MANUAL_REMINDER"];

export default async function Automations() {
  await ensureTemplates();
  const [templates, logs, settings, sampleEvent] = await Promise.all([
    prisma.messageTemplate.findMany(),
    prisma.messageLog.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { customer: { select: { name: true } } } }),
    getSettings(),
    prisma.event.findFirst({ where: { status: { not: "CANCELLED" } }, orderBy: { startAt: "desc" }, include: { customer: true, operator: true } }),
  ]);
  const sample = sampleEvent ? templateVars({ event: sampleEvent, customer: sampleEvent.customer, settings }) : {};
  const provider = whatsappProvider();
  const timing = (k: string, t: (typeof templates)[number]) =>
    k === "REMINDER_BEFORE" ? `${t.offsetDays} ימים לפני אירוע מאושר · ${t.sendHour}:00`
      : k === "THANKS_PAYMENT" ? `${t.offsetDays === 1 ? "למחרת האירוע" : `${t.offsetDays} ימים אחרי האירוע`} · ${t.sendHour}:00`
        : k === "PAYMENT_FOLLOWUP" ? `${t.offsetDays} ימים אחרי הודעת התודה, רק אם יש יתרה · ${t.sendHour}:00`
          : "שליחה ידנית מכרטיס אירוע";

  return (
    <>
      <TopBar title="הודעות ואוטומציות" />
      <Page className="max-w-3xl">
        <div className="card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-zeldi-purple/60">ספק וואטסאפ</div>
              <div className="font-display text-lg font-bold text-zeldi-purple">{provider === "greenapi" ? "Green API" : provider === "cloud" ? "WhatsApp Cloud API" : provider === "manual" ? "ידני – אתה לוחץ שלח" : "מצב בדיקה (לא שולח באמת)"}</div>
            </div>
            <span className={cn("chip", provider === "mock" ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-emerald-50 text-emerald-700 ring-emerald-200")}>{provider === "mock" ? "בדיקה" : "פעיל"}</span>
          </div>
          <p className="text-xs text-zeldi-purple/55">{provider === "manual" && <>ההודעות מוכנות כל בוקר ברשימה &quot;הודעות לשליחה היום&quot; בדף הבית. לוחצים &quot;שליחה&quot;, הוואטסאפ שלך נפתח עם ההודעה, ושולחים. </>}האוטומציות רצות כל בוקר ובכל כניסה לדף הבית. הודעה לא נשלחת פעמיים לאותו אירוע. ניתן לכבות אוטומציות לאירוע ספציפי בטופס האירוע. פרטי התשלום והחתימה נערכים ב<Link href="/settings" className="font-semibold text-zeldi-mauve">הגדרות</Link>.</p>
          <RunAutomations />
        </div>

        <Section title="תבניות הודעות">
          <div className="space-y-4">
            {ORDER.map((k) => templates.find((t) => t.key === k)).filter(Boolean).map((t) => (
              <TemplateEditor key={t!.key} t={t!} vars={TEMPLATE_VARIABLES} sample={sample} timing={timing(t!.key, t!)} />
            ))}
          </div>
        </Section>

        <Section title="יומן שליחות">
          <div className="card divide-y divide-zeldi-line">
            {logs.length ? logs.map((m) => (
              <details key={m.id} className="p-3">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate"><b>{m.customer?.name ?? m.phone}</b> · {TRIGGERS[m.trigger as TriggerKey] ?? m.trigger}</span>
                  <span className="shrink-0 text-zeldi-purple/50">{fmtDateTime(m.createdAt)}</span>
                  <span className="shrink-0 text-xs font-semibold">{m.status === "FAILED" ? "נכשל" : m.status === "MOCK" ? "בדיקה" : m.status === "PENDING" ? "בתהליך" : m.status === "TO_SEND" ? "מחכה לשליחה" : m.status === "SKIPPED" ? "דולג" : "נשלח"}</span>
                </summary>
                {m.error && <div className="mt-2 text-sm text-rose-600">{m.error}</div>}
                <p className="mt-2 whitespace-pre-line rounded-2xl bg-[#E7FFDB] p-3 text-sm">{m.body}</p>
              </details>
            )) : <div className="p-4 text-sm text-zeldi-purple/50">עוד לא נשלחו הודעות</div>}
          </div>
        </Section>
      </Page>
    </>
  );
}
