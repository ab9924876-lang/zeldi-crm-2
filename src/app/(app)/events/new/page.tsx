import { prisma } from "@/lib/db";
import { createEvent } from "@/app/actions";
import { EventForm } from "@/components/event-form";
import { TopBar } from "@/components/nav";
import { Page } from "@/components/ui";
import { ymd } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const metadata = { title: "אירוע חדש" };

export default async function NewEvent({ searchParams }: { searchParams: Promise<{ customerId?: string; date?: string }> }) {
  const { customerId, date } = await searchParams;
  const [customers, operators] = await Promise.all([
    prisma.customer.findMany({ select: { id: true, name: true, phone: true }, orderBy: { updatedAt: "desc" } }),
    prisma.operator.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <TopBar title="אירוע חדש" back={customerId ? `/customers/${customerId}` : "/calendar"} />
      <Page className="max-w-2xl">
        <EventForm action={createEvent} customers={customers} operators={operators} defaultCustomerId={customerId}
          defaults={{ date: date ?? ymd(new Date()), startTime: "10:00", endTime: "" }} />
      </Page>
    </>
  );
}
