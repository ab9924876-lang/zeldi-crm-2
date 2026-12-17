import Link from "next/link";
import { addDays, addMonths, startOfDay, startOfMonth } from "date-fns";
import { prisma } from "@/lib/db";
import { nowIL, fmtDateLong, dayDiff } from "@/lib/dates";
import { ils } from "@/lib/format";
import { balanceOf, debtSince } from "@/lib/money";
import { TopBar } from "@/components/nav";
import { EventRow } from "@/components/event-row";
import { Empty, Page, Section, Stat } from "@/components/ui";
import { Bokeh } from "@/components/brand";
import { ToSendList } from "@/components/to-send-list";
import { runAutomations } from "@/lib/automations";
import { TRIGGERS, type TriggerKey } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const now = nowIL();
  const today = startOfDay(now);
  const h = now.getHours();
  // מכין את ההודעות של היום גם בלי לחכות להרצה היומית (בטוח להרצה חוזרת)
  try { await runAutomations(); } catch (e) { console.error("automations", e); }

  const toSend = await prisma.messageLog.findMany({
    where: { status: "TO_SEND" },
    orderBy: { createdAt: "asc" },
    include: { customer: { select: { name: true } } },
  });

  const greet = h < 12 ? "בוקר טוב" : h < 17 ? "צהריים טובים" : h < 21 ? "ערב טוב" : "לילה טוב";

  const [todayEvents, upcoming, debts, leads, tentative, monthCount] = await Promise.all([
    prisma.event.findMany({
      where: { startAt: { gte: today, lt: addDays(today, 1) }, status: { not: "CANCELLED" } },
      include: { customer: true, operator: true },
      orderBy: { startAt: "asc" },
    }),
    prisma.event.findMany({
      where: { startAt: { gte: addDays(today, 1), lt: addDays(today, 8) }, status: { in: ["CONFIRMED", "TENTATIVE"] } },
      include: { customer: true, operator: true },
      orderBy: { startAt: "asc" },
    }),
    prisma.event.findMany({ where: { status: "COMPLETED", startAt: { gte: debtSince() } }, select: { price: true, paidAmount: true, startAt: true } }),
    prisma.customer.count({ where: { stage: "LEAD" } }),
    prisma.event.count({ where: { status: "TENTATIVE", startAt: { gte: today } } }),
    prisma.event.count({
      where: { status: { in: ["CONFIRMED", "COMPLETED"] }, startAt: { gte: startOfMonth(now), lt: addMonths(startOfMonth(now), 1) } },
    }),
  ]);
  const open = debts.filter((d) => balanceOf(d) > 0);
  const openSum = open.reduce((s, d) => s + balanceOf(d), 0);
  const overdue = open.filter((d) => dayDiff(d.startAt, now) > 14).length;

  return (
    <>
      <TopBar title="" />
      <Page>
        <div className="relative overflow-hidden rounded-3xl bg-hero px-6 pb-8 pt-6 text-white shadow-card rounded-br-curve">
          <Bokeh />
          <div className="relative text-sm text-white/80">{fmtDateLong(now)}</div>
          <div className="hand-thin relative mt-1 text-[44px] leading-tight">{greet} זלדי</div>
          <p className="relative mt-1 text-[17px] text-white/90">
            {todayEvents.length ? <>היום יש <b>{todayEvents.length}</b> אירועים – ככה עושים שמח! ⭐</> : "אין אירועים היום – זמן מצוין לסגור לידים 💜"}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="חובות פתוחים" value={ils(openSum)} tone="mauve" href="/collections" />
          <Stat label="ממתינים מעל שבועיים" value={overdue} tone="orange" href="/collections" />
          <Stat label="שריונים זמניים" value={tentative} href="/calendar?view=list&status=TENTATIVE" />
          <Stat label="לידים פתוחים" value={leads} tone="teal" href="/customers?stage=LEAD" />
        </div>

        <Section title="הודעות לשליחה היום" action={toSend.length ? <span className="chip bg-[#25D366]/15 text-[#128C4A] ring-[#25D366]/30">{toSend.length}</span> : undefined}>
          <ToSendList items={toSend.map((m) => ({
            id: m.id,
            name: m.customer?.name ?? m.phone,
            trigger: TRIGGERS[m.trigger as TriggerKey] ?? m.trigger,
            phone: m.phone,
            body: m.body,
          }))} />
        </Section>

        <Section title="היום" action={<Link href="/calendar?view=day" className="text-sm font-semibold text-zeldi-mauve">ליומן ←</Link>}>
          {todayEvents.length ? <div className="space-y-2">{todayEvents.map((e) => <EventRow key={e.id} e={e} showDate={false} />)}</div>
            : <Empty>אין אירועים היום</Empty>}
        </Section>

        <Section title="7 הימים הקרובים" action={<span className="text-sm text-zeldi-purple/50">{monthCount} אירועים החודש</span>}>
          {upcoming.length ? <div className="space-y-2">{upcoming.map((e) => <EventRow key={e.id} e={e} />)}</div>
            : <Empty href="/events/new" cta="+ אירוע חדש">השבוע עוד פנוי</Empty>}
        </Section>
      </Page>
    </>
  );
}
