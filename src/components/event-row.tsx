import Link from "next/link";
import type { Customer, Event, Operator } from "@prisma/client";
import { ACTIVITY_TYPES, type ActivityType } from "@/lib/constants";
import { fmtDate, hm } from "@/lib/dates";
import { ils, cn } from "@/lib/format";
import { paymentStatusOf } from "@/lib/money";
import { ActivityIcon, PayChip, StatusChip } from "./ui";

type E = Event & { customer?: Customer; operator?: Operator | null };

export function EventRow({ e, showDate = true, showCustomer = true }: { e: E; showDate?: boolean; showCustomer?: boolean }) {
  const act = ACTIVITY_TYPES[e.activityType as ActivityType] ?? ACTIVITY_TYPES.OTHER;
  return (
    <Link href={`/events/${e.id}`} className={cn("card flex items-stretch gap-3 p-3 active:bg-zeldi-mist", e.status === "CANCELLED" && "opacity-60")}>
      <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-2xl text-white" style={{ background: act.color }}>
        <ActivityIcon type={e.activityType} className="h-5 w-5" />
        <span className="mt-1 text-[13px] font-bold">{hm(e.startAt)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <div className="truncate font-bold text-zeldi-deep">{showCustomer && e.customer ? e.customer.name : act.label}</div>
        </div>
        <div className="truncate text-sm text-zeldi-purple/70">{e.equipmentDetails || act.label}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-zeldi-purple/55">
          {showDate && <span>{fmtDate(e.startAt)}</span>}
          {e.city && <span>· {e.city}</span>}
          {e.participants ? <span>· {e.participants} משת׳</span> : null}
          {e.operator && <span className="inline-flex items-center gap-1">· <span className="h-2 w-2 rounded-full" style={{ background: e.operator.color }} />{e.operator.name}</span>}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between gap-1">
        <StatusChip status={e.status} />
        <div className="text-sm font-bold text-zeldi-purple">{ils(e.price)}</div>
        <PayChip status={paymentStatusOf(e)} />
      </div>
    </Link>
  );
}
