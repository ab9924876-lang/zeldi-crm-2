import Link from "next/link";
import { addDays, addMonths, addWeeks, isSameMonth } from "date-fns";
import { ChevronRight, ChevronLeft, Filter } from "lucide-react";
import { prisma } from "@/lib/db";
import { ACTIVITY_TYPES, EVENT_STATUS, type ActivityType, type EventStatus } from "@/lib/constants";
import { fmtDateLong, fmtDayMonth, fmtMonthTitle, fmtWeekday, parseAnchor, rangeFor, toIL, ymd } from "@/lib/dates";
import { cn } from "@/lib/format";
import { TopBar } from "@/components/nav";
import { EventRow } from "@/components/event-row";
import { Empty, Page } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "יומן" };

type SP = { view?: string; date?: string; type?: string; operator?: string; status?: string };
const VIEWS = [["month", "חודש"], ["week", "שבוע"], ["day", "יום"], ["list", "רשימה"]] as const;
type View = (typeof VIEWS)[number][0];

export default async function CalendarPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const view = (VIEWS.some(([v]) => v === sp.view) ? sp.view : "month") as View;
  const anchor = parseAnchor(sp.date);
  const { from, to } = rangeFor(view, anchor);
  const href = (p: Partial<SP>) => {
    const q = new URLSearchParams(Object.entries({ ...sp, view, ...p }).filter(([, v]) => v) as [string, string][]);
    return `/calendar?${q}`;
  };

  const [events, operators] = await Promise.all([
    prisma.event.findMany({
      where: {
        startAt: { gte: from, lt: to },
        ...(sp.type ? { activityType: sp.type } : {}),
        ...(sp.operator ? { operatorId: sp.operator === "none" ? null : sp.operator } : {}),
        ...(sp.status ? { status: sp.status } : { status: { not: "CANCELLED" } }),
      },
      include: { customer: true, operator: true },
      orderBy: { startAt: "asc" },
    }),
    prisma.operator.findMany({ orderBy: { name: "asc" } }),
  ]);

  const byDay = new Map<string, typeof events>();
  for (const e of events) {
    const k = ymd(e.startAt);
    byDay.set(k, [...(byDay.get(k) ?? []), e]);
  }

  const step = (n: number) =>
    ymd(view === "month" ? addMonths(toIL(anchor), n) : view === "week" ? addWeeks(toIL(anchor), n) : addDays(toIL(anchor), n * (view === "list" ? 30 : 1)));
  const title =
    view === "month" ? fmtMonthTitle(anchor)
      : view === "day" ? fmtDateLong(anchor)
        : `${fmtDayMonth(from)} – ${fmtDayMonth(addDays(to, -1))}`;
  const todayKey = ymd(new Date());
  const selKey = ymd(anchor);
  const filtersOn = !!(sp.type || sp.operator || sp.status);

  return (
    <>
      <TopBar title="יומן אירועים" />
      <Page className="space-y-4">
        {/* בחירת תצוגה */}
        <div className="flex rounded-2xl bg-white p-1 shadow-card ring-1 ring-zeldi-line">
          {VIEWS.map(([v, l]) => (
            <Link key={v} href={href({ view: v })} className={cn("flex-1 rounded-xl py-2 text-center text-sm font-bold", view === v ? "bg-zeldi-purple text-white" : "text-zeldi-purple/60")}>{l}</Link>
          ))}
        </div>

        {/* ניווט תאריכים */}
        <div className="flex items-center gap-2">
          <Link href={href({ date: step(-1) })} className="grid h-10 w-10 place-items-center rounded-full bg-white ring-1 ring-zeldi-line" aria-label="הקודם"><ChevronRight className="h-5 w-5" /></Link>
          <h2 className="h-title flex-1 text-center text-lg">{title}</h2>
          <Link href={href({ date: step(1) })} className="grid h-10 w-10 place-items-center rounded-full bg-white ring-1 ring-zeldi-line" aria-label="הבא"><ChevronLeft className="h-5 w-5" /></Link>
          <Link href={href({ date: todayKey })} className="btn-soft h-10 px-3 text-sm">היום</Link>
        </div>

        {/* סינון */}
        <details className="card p-3" open={filtersOn}>
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-bold text-zeldi-purple">
            <Filter className="h-4 w-4" />סינון {filtersOn && <span className="chip bg-zeldi-mauve text-white ring-zeldi-mauve">פעיל</span>}
            {filtersOn && <Link href={`/calendar?view=${view}&date=${selKey}`} className="mr-auto text-xs text-zeldi-mauve">ניקוי</Link>}
          </summary>
          <div className="mt-3 space-y-3">
            <FilterRow label="ציוד / הפעלה" items={Object.entries(ACTIVITY_TYPES).map(([k, a]) => [k, `${a.emoji} ${a.label}`])} current={sp.type} make={(v) => href({ type: v })} />
            <FilterRow label="מפעילה" items={[...operators.map((o) => [o.id, o.name] as [string, string]), ["none", "לא שובצה"]]} current={sp.operator} make={(v) => href({ operator: v })} />
            <FilterRow label="סטטוס" items={Object.entries(EVENT_STATUS).map(([k, s]) => [k, s.label])} current={sp.status} make={(v) => href({ status: v })} />
          </div>
        </details>

        {view === "month" && (
          <>
            <div className="card overflow-hidden p-2">
              <div className="grid grid-cols-7 pb-1 text-center text-[11px] font-bold text-zeldi-purple/50">
                {["א", "ב", "ג", "ד", "ה", "ו", "ש"].map((d) => <div key={d}>{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: Math.round((+to - +from) / 86400000) }, (_, i) => {
                  const d = addDays(from, i);
                  const k = ymd(d);
                  const list = byDay.get(k) ?? [];
                  return (
                    <Link key={k} href={href({ date: k })} scroll={false}
                      className={cn("flex min-h-[54px] flex-col rounded-xl p-1 text-right lg:min-h-[104px]",
                        k === selKey ? "bg-zeldi-purple text-white" : "hover:bg-zeldi-mist",
                        !isSameMonth(toIL(d), toIL(anchor)) && k !== selKey && "opacity-35")}>
                      <span className={cn("grid h-6 w-6 place-items-center rounded-full text-[13px] font-bold", k === todayKey && k !== selKey && "bg-zeldi-mauve text-white")}>{toIL(d).getDate()}</span>
                      {/* מובייל: נקודות צבעוניות · דסקטופ: שמות */}
                      <div className="mt-auto flex flex-wrap gap-0.5 lg:hidden">
                        {list.slice(0, 4).map((e) => <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ background: ACTIVITY_TYPES[e.activityType as ActivityType]?.color }} />)}
                      </div>
                      <div className="mt-1 hidden space-y-0.5 lg:block">
                        {list.slice(0, 3).map((e) => (
                          <div key={e.id} className="truncate rounded-md px-1 text-[11px] font-semibold text-white" style={{ background: ACTIVITY_TYPES[e.activityType as ActivityType]?.color, opacity: e.status === "TENTATIVE" ? 0.6 : 1 }}>
                            {ACTIVITY_TYPES[e.activityType as ActivityType]?.emoji} {e.customer.name}
                          </div>
                        ))}
                        {list.length > 3 && <div className="text-[11px] opacity-70">+{list.length - 3}</div>}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
            <DayList k={selKey} list={byDay.get(selKey) ?? []} />
          </>
        )}

        {view === "day" && <DayList k={selKey} list={byDay.get(selKey) ?? []} hideTitle />}

        {(view === "week" || view === "list") && (
          <div className="space-y-5">
            {view === "week"
              ? Array.from({ length: 7 }, (_, i) => ymd(addDays(from, i))).map((k) => <DayList key={k} k={k} list={byDay.get(k) ?? []} compact />)
              : [...byDay.entries()].map(([k, list]) => <DayList key={k} k={k} list={list} />)}
            {view === "list" && !events.length && <Empty href="/events/new" cta="+ אירוע חדש">אין אירועים ב-30 הימים האלה</Empty>}
          </div>
        )}

        <div className="flex flex-wrap gap-x-3 gap-y-1 px-1 text-[11px] text-zeldi-purple/60">
          {Object.values(EVENT_STATUS).map((s) => <span key={s.label} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: s.dot }} />{s.label}</span>)}
        </div>
      </Page>
    </>
  );
}

function FilterRow({ label, items, current, make }: { label: string; items: [string, string][]; current?: string; make: (v?: string) => string }) {
  return (
    <div>
      <div className="mb-1.5 text-xs font-semibold text-zeldi-purple/55">{label}</div>
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
        {items.map(([k, l]) => (
          <Link key={k} href={make(current === k ? undefined : k)}
            className={cn("chip h-8 px-3 text-[13px]", current === k ? "bg-zeldi-purple text-white ring-zeldi-purple" : "bg-zeldi-mist text-zeldi-purple ring-zeldi-line")}>{l}</Link>
        ))}
      </div>
    </div>
  );
}

function DayList({ k, list, hideTitle, compact }: { k: string; list: Parameters<typeof EventRow>[0]["e"][]; hideTitle?: boolean; compact?: boolean }) {
  const d = parseAnchor(k);
  const isToday = k === ymd(new Date());
  return (
    <section className="space-y-2">
      {!hideTitle && (
        <div className="flex items-baseline justify-between px-1">
          <h3 className={cn("font-display font-bold", isToday ? "text-zeldi-mauve" : "text-zeldi-purple")}>
            {fmtWeekday(d)} · {fmtDayMonth(d)} {isToday && "· היום"}
          </h3>
          <Link href={`/events/new?date=${k}`} className="text-xs font-semibold text-zeldi-mauve">+ אירוע</Link>
        </div>
      )}
      {list.length ? list.map((e) => <EventRow key={e.id} e={e} showDate={false} />)
        : compact ? <div className="rounded-2xl border border-dashed border-zeldi-line px-4 py-2 text-sm text-zeldi-purple/40">פנוי</div>
          : <Empty href={`/events/new?date=${k}`} cta="+ אירוע ביום הזה">אין אירועים</Empty>}
    </section>
  );
}
