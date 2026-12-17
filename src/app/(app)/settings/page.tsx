import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { invoiceProvider } from "@/lib/invoicing";
import { logout, saveOperator, toggleOperator, updateSettings } from "@/app/actions";
import { TopBar } from "@/components/nav";
import { ExportButton, Page, Section } from "@/components/ui";
import { LeadmeImport } from "@/components/leadme-import";

export const maxDuration = 60;
import { Submit } from "@/components/submit";
import { Logo, ContactBar } from "@/components/brand";
import { cn } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "הגדרות" };

export default async function Settings() {
  const [s, operators] = await Promise.all([getSettings(), prisma.operator.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] })]);
  const inv = invoiceProvider();
  return (
    <>
      <TopBar title="הגדרות ומפעילות" />
      <Page className="max-w-2xl">
        <Section title="מפעילות">
          <div className="card divide-y divide-zeldi-line">
            {operators.map((o) => (
              <div key={o.id} className={cn("flex items-center gap-3 p-3", !o.active && "opacity-50")}>
                <span className="h-4 w-4 rounded-full" style={{ background: o.color }} />
                <div className="flex-1"><div className="font-semibold">{o.name}</div>{o.phone && <div className="text-sm text-zeldi-purple/50" dir="ltr" style={{ textAlign: "right" }}>{o.phone}</div>}</div>
                <form action={toggleOperator.bind(null, o.id)}><button className="chip h-8 bg-zeldi-mist px-3 text-zeldi-purple ring-zeldi-line">{o.active ? "השבתה" : "הפעלה"}</button></form>
              </div>
            ))}
            <form action={saveOperator} className="grid grid-cols-[1fr_1fr_auto] gap-2 p-3">
              <input name="name" required placeholder="שם המפעילה" className="input" />
              <input name="phone" type="tel" dir="ltr" placeholder="טלפון" className="input text-right" />
              <input name="color" type="color" defaultValue="#AC5081" className="h-12 w-12 cursor-pointer rounded-2xl border-0 bg-zeldi-mist p-1" />
              <Submit className="col-span-3">+ הוספת מפעילה</Submit>
            </form>
          </div>
        </Section>

        <Section title="פרטים להודעות">
          <form action={updateSettings} className="card space-y-4 p-5">
            <div>
              <label className="label">הוראות תשלום (נכנס ל{"{{הוראות_תשלום}}"} ו{"{{פרטי_תשלום}}"})</label>
              <textarea name="payment_instructions" rows={5} defaultValue={s.payment_instructions} className="input" />
            </div>
            <div>
              <label className="label">דגשים כלליים לקראת אירוע (ברירת מחדל ל{"{{דגשים}}"})</label>
              <textarea name="default_client_notes" rows={4} defaultValue={s.default_client_notes} className="input" />
            </div>
            <div>
              <label className="label">חתימה</label>
              <input name="signature" defaultValue={s.signature} className="input" />
            </div>
            <Submit className="w-full">שמירה</Submit>
          </form>
        </Section>

        <Section title="הורדה לאקסל">
          <div className="grid gap-2 sm:grid-cols-3">
            <ExportButton kind="customers" label="כל הלקוחות והלידים" />
            <ExportButton kind="events" label="כל האירועים" />
            <ExportButton kind="debts" label="מי חייב כסף" />
          </div>
        </Section>

        <Section title="ייבוא מלידמי">
          <LeadmeImport />
        </Section>

        <Section title="חיבורים">
          <div className="card space-y-2 p-4 text-sm">
            <div className="flex justify-between"><span>וואטסאפ</span><b>{(process.env.WHATSAPP_PROVIDER || "manual") === "manual" ? "ידני – אתה לוחץ שלח" : process.env.WHATSAPP_PROVIDER}</b></div>
            <div className="flex justify-between"><span>חשבוניות / קבלות</span><b>{inv ? inv.name : "לא מחובר (סאמיט / iCount – מוכן לחיבור)"}</b></div>
            <p className="pt-1 text-xs text-zeldi-purple/55">החיבורים מוגדרים במשתני הסביבה (.env) – ראו README.</p>
          </div>
        </Section>

        <form action={logout}><button className="btn-ghost w-full">יציאה מהמערכת</button></form>

        <div className="overflow-hidden rounded-3xl bg-white pt-6 text-center shadow-card">
          <div className="flex justify-center"><Logo size={90} /></div>
          <div className="tagline my-3">הפעלות יחודיות | השכרת אביזרים | בית ספר למפעילות</div>
          <ContactBar />
        </div>
      </Page>
    </>
  );
}
