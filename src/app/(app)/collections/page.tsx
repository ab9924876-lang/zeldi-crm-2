import Link from "next/link";
import { prisma } from "@/lib/db";
import { ACTIVITY_TYPES, TRIGGERS, type ActivityType, type TriggerKey } from "@/lib/constants";
import { dayDiff, fmtDate, fmtDateTime } from "@/lib/dates";
import { cn, ils } from "@/lib/format";
import { balanceOf, debtSince, DEBT_MONTHS, paymentStatusOf } from "@/lib/money";
import { TopBar } from "@/components/nav";
import { ActivityIcon, CallWaButtons, Empty, ExportButton, Page, PayChip } from "@/components/ui";
import { QuickActions } from "@/components/quick-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "גבייה וחובות" };

const BUCKETS = [
  { key: "all", label: "הכל", test: () => true },
  { key: "week", label: "עד שבוע", test: (d: number) => d <= 7 },
  { key: "month", label: "8–30 יום", test: (d: number) => d > 7 && d <= 30 },
  { key: "old", label: "מעל 30 יום", test: (d: number) => d > 30 },
];

export default async function Collections({ searchParams }: { searchParams: Promise<{ b?: string }> }) {
  const { b = "all" } = await searchParams;
  const events = await prisma.event.findMany({
    where: { status: "COMPLETED", paidAmount: { lt: prisma.event.fields.price }, startAt: { gte: debtSince() } },
    include: {
      customer: true,
      messages: { where: { trigger: { in: ["THANKS_PAYMENT", "PAYMENT_FOLLOWUP", "MANUAL"] }, status: { not: "FAILED" } }, orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { startAt: "asc" }, // הוותיק ביותר ראשון = הכי הרבה ימים מאז האירוע
  });
  const now = new Date();
  const rows = events.map((e) => ({ e, days: dayDiff(e.startAt, now), balance: balanceOf(e) }));
  const bucket = BUCKETS.find((x) => x.key === b) ?? BUCKETS[0];
  const shown = rows.filter((r) => bucket.test(r.days));
  const total = rows.reduce((s, r) => s + r.balance, 0);
  const sum = (t: (d: number) => boolean) => rows.filter((r) => t(r.days)).reduce((s, r) => s + r.balance, 0);

  return (
    <>
      <TopBar title="גבייה וחובות" action={<ExportButton kind="debts" />} />
      <Page className="space-y-4">
        <div className="relative overflow-hidden rounded-3xl bg-zeldi-purple p-5 text-white shadow-card rounded-br-curve">
          <div className="text-sm text-white/70">סה״כ פתוח לגבייה</div>
          <div className="font-display text-4xl font-extrabold">{ils(total)}</div>
          <div className="mt-1 text-sm text-zeldi-star">{rows.length} אירועים שהסתיימו וטרם שולמו במלואם · מ-{DEBT_MONTHS} החודשים האחרונים</div>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {BUCKETS.map((x) => (
            <Link key={x.key} href={`/collections?b=${x.key}`}
              className={cn("flex shrink-0 flex-col rounded-2xl px-4 py-2 ring-1", b === x.key ? "bg-zeldi-mauve text-white ring-zeldi-mauve" : "bg-white text-zeldi-purple ring-zeldi-line")}>
              <span className="text-xs font-semibold opacity-80">{x.label}</span>
              <span className="font-display font-extrabold">{ils(sum(x.test))}</span>
            </Link>
          ))}
        </div>

        {shown.length ? (
          <div className="space-y-3">
            {shown.map(({ e, days, balance }) => {
              const act = ACTIVITY_TYPES[e.activityType as ActivityType] ?? ACTIVITY_TYPES.OTHER;
              const last = e.messages[0];
              return (
                <div key={e.id} className="card space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className={cn("flex w-16 shrink-0 flex-col items-center rounded-2xl py-2 text-white", days > 30 ? "bg-rose-500" : days > 7 ? "bg-zeldi-orange" : "bg-zeldi-lilac")}>
                      <span className="font-display text-2xl font-extrabold leading-none">{days}</span>
                      <span className="text-[11px]">ימים</span>
                    </div>
                    <Link href={`/events/${e.id}`} className="min-w-0 flex-1">
                      <div className="truncate font-bold">{e.customer.name}</div>
                      <div className="truncate text-sm text-zeldi-purple/65"><ActivityIcon type={e.activityType} className="inline h-3.5 w-3.5 align-[-2px]" /> {e.equipmentDetails || act.label} · {fmtDate(e.startAt)}</div>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-display text-lg font-extrabold text-zeldi-mauve">{ils(balance)}</span>
                        <span className="text-xs text-zeldi-purple/50">מתוך {ils(e.price)}</span>
                        <PayChip status={paymentStatusOf(e)} />
                      </div>
                    </Link>
                    <CallWaButtons phone={e.customer.phone} size="sm" />
                  </div>
                  <div className="text-xs text-zeldi-purple/50">
                    {last ? <>תזכורת אחרונה: {TRIGGERS[last.trigger as TriggerKey]} · {fmtDateTime(last.createdAt)}</> : "עוד לא נשלחה תזכורת תשלום"}
                  </div>
                  <QuickActions eventId={e.id} balance={balance} compact />
                </div>
              );
            })}
          </div>
        ) : <Empty>אין חובות פתוחים כאן – כל הכבוד! 🎉</Empty>}
      </Page>
    </>
  );
}
