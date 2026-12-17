import Link from "next/link";
import { CalendarDays, Clock, MapPin, Users, UserRound, Phone } from "lucide-react";
import type { Event, Operator } from "@prisma/client";
import { Bokeh } from "./brand";
import { ActivityIcon, StatusChip, PayChip } from "./ui";
import { ACTIVITY_TYPES, type ActivityType } from "@/lib/constants";
import { fmtDateLong, hm, dayDiff } from "@/lib/dates";
import { ils, prettyPhone, telHref } from "@/lib/format";
import { balanceOf, paymentStatusOf } from "@/lib/money";

/**
 * קוביית "האירוע המרכזי" – בסגנון הפלאייר של זלדי:
 * גרדיאנט סגול→ורוד→כתום עם בוקה, ופינה ימנית-תחתונה מעוגלת בקשת גדולה אל האזור הלבן.
 */
export function EventHero({
  event,
  label = "האירוע הקרוב",
  deposit = 0,
}: {
  event: Event & { operator?: Operator | null };
  label?: string;
  deposit?: number;
}) {
  const act = ACTIVITY_TYPES[event.activityType as ActivityType] ?? ACTIVITY_TYPES.OTHER;
  const pay = paymentStatusOf(event);
  const balance = balanceOf(event);
  const days = dayDiff(new Date(), event.startAt);
  const when = days === 0 ? "היום!" : days === 1 ? "מחר" : days > 1 ? `בעוד ${days} ימים` : days === -1 ? "אתמול" : `לפני ${-days} ימים`;

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-zeldi-line">
      <Link href={`/events/${event.id}`} className="relative block bg-hero px-5 pb-7 pt-4 text-white rounded-br-curve">
        <Bokeh />
        <div className="relative flex items-center justify-between">
          <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold backdrop-blur">{label} · {when}</span>
          <StatusChip status={event.status} />
        </div>
        <div className="relative mt-3 grid h-11 w-11 place-items-center rounded-2xl bg-white/20 backdrop-blur"><ActivityIcon type={event.activityType} className="h-6 w-6" /></div>
        <h3 className="relative mt-1 font-display text-2xl font-extrabold leading-tight drop-shadow-sm">
          {event.equipmentDetails || act.label}
        </h3>
        {event.equipmentDetails && <div className="relative mt-0.5 text-sm text-white/85">{act.label}</div>}
        <div className="relative mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-[15px]">
          <span className="col-span-2 flex items-center gap-1.5"><CalendarDays className="h-4 w-4 opacity-80" />{fmtDateLong(event.startAt)}</span>
          <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 opacity-80" />{hm(event.startAt)}{event.endAt ? `–${hm(event.endAt)}` : ""}</span>
          <span className="flex items-center gap-1.5"><Users className="h-4 w-4 opacity-80" />{event.participants ? `${event.participants} משתתפים` : "— משתתפים"}</span>
          {event.operator && <span className="flex items-center gap-1.5"><UserRound className="h-4 w-4 opacity-80" />{event.operator.name}</span>}
        </div>
      </Link>

      <div className="space-y-3 px-5 pb-5 pt-3">
        <div className="flex items-start gap-2 text-[15px]">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zeldi-mauve" />
          {event.address || event.city ? (
            <a className="underline-offset-2 hover:underline" target="_blank" rel="noreferrer"
              href={`https://waze.com/ul?q=${encodeURIComponent([event.address, event.city].filter(Boolean).join(" "))}&navigate=yes`}>
              {[event.address, event.city].filter(Boolean).join(", ")}
            </a>
          ) : <span className="text-zeldi-purple/40">אין כתובת</span>}
        </div>
        {(event.siteContactName || event.siteContactPhone) && (
          <div className="flex items-center gap-2 text-[15px]">
            <Phone className="h-4 w-4 shrink-0 text-zeldi-mauve" />
            <span>בשטח: {event.siteContactName}</span>
            {event.siteContactPhone && <a href={telHref(event.siteContactPhone)} className="font-semibold text-zeldi-purple" dir="ltr">{prettyPhone(event.siteContactPhone)}</a>}
          </div>
        )}
        <div className="flex items-end justify-between rounded-2xl bg-zeldi-mist px-4 py-3">
          <div>
            <div className="text-xs font-semibold text-zeldi-purple/55">מחיר סופי</div>
            <div className="font-display text-2xl font-extrabold text-zeldi-purple">{ils(event.price)}</div>
            <div className="mt-0.5 text-xs text-zeldi-purple/60">
              {deposit > 0 && <>מקדמה {ils(deposit)} · </>}
              {balance > 0 ? <>יתרה <b className="text-zeldi-mauve">{ils(balance)}</b></> : "אין יתרה"}
            </div>
          </div>
          <PayChip status={pay} className="text-sm px-3 py-1" />
        </div>
      </div>
    </div>
  );
}
