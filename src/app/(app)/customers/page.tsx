import Link from "next/link";
import { Search, UserPlus } from "lucide-react";
import { prisma } from "@/lib/db";
import { CUSTOMER_KINDS, CUSTOMER_STAGES } from "@/lib/constants";
import { cn, prettyPhone } from "@/lib/format";
import { fmtDate } from "@/lib/dates";
import { TopBar } from "@/components/nav";
import { CallWaButtons, Empty, ExportButton, Page } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "לקוחות" };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; stage?: string }> }) {
  const { q = "", stage } = await searchParams;
  const digits = q.replace(/\D/g, "");
  const customers = await prisma.customer.findMany({
    where: {
      ...(stage ? { stage } : {}),
      ...(q
        ? { OR: [{ name: { contains: q } }, { organization: { contains: q } }, { city: { contains: q } }, ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : [])] }
        : {}),
    },
    include: { events: { orderBy: { startAt: "desc" }, take: 1, select: { startAt: true } } },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });
  const tabs = [["", "הכל"], ["LEAD", "לידים"], ["CUSTOMER", "לקוחות"], ["INACTIVE", "לא פעילים"]] as const;

  return (
    <>
      <TopBar title="לקוחות ולידים" action={<><ExportButton kind="customers" /><Link href="/customers/new" className="btn-primary h-10 px-3 text-sm" aria-label="לקוח חדש"><UserPlus className="h-4 w-4" /><span className="hidden sm:inline">חדש</span></Link></>} />
      <Page className="space-y-4">
        <form className="relative">
          <Search className="pointer-events-none absolute right-4 top-3.5 h-5 w-5 text-zeldi-purple/40" />
          <input name="q" defaultValue={q} placeholder="חיפוש שם, טלפון, עיר…" className="input pr-11" />
          {stage && <input type="hidden" name="stage" value={stage} />}
        </form>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {tabs.map(([k, l]) => (
            <Link key={k} href={`/customers?${new URLSearchParams({ ...(k ? { stage: k } : {}), ...(q ? { q } : {}) })}`}
              className={cn("chip h-9 px-4 text-sm", (stage ?? "") === k ? "bg-zeldi-purple text-white ring-zeldi-purple" : "bg-white text-zeldi-purple ring-zeldi-line")}>{l}</Link>
          ))}
        </div>
        {customers.length ? (
          <div className="space-y-2">
            {customers.map((c) => (
              <div key={c.id} className="card flex items-center gap-3 p-3">
                <Link href={`/customers/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-zeldi-mist font-display text-lg font-extrabold text-zeldi-purple">{c.name.trim()[0]}</div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-bold">{c.name}</span>
                      <span className={cn("chip", CUSTOMER_STAGES[c.stage as keyof typeof CUSTOMER_STAGES]?.cls)}>{CUSTOMER_STAGES[c.stage as keyof typeof CUSTOMER_STAGES]?.label}</span>
                    </div>
                    <div className="truncate text-sm text-zeldi-purple/60">
                      <span dir="ltr">{prettyPhone(c.phone)}</span> · {CUSTOMER_KINDS[c.kind as keyof typeof CUSTOMER_KINDS]}{c.city ? ` · ${c.city}` : ""}
                    </div>
                    {c.events[0] && <div className="text-xs text-zeldi-purple/45">אירוע אחרון: {fmtDate(c.events[0].startAt)}</div>}
                  </div>
                </Link>
                <CallWaButtons phone={c.phone} size="sm" />
              </div>
            ))}
          </div>
        ) : <Empty href="/customers/new" cta="+ לקוח חדש">לא נמצאו לקוחות</Empty>}
      </Page>
    </>
  );
}
