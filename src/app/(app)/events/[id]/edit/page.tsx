import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { deleteEvent, updateEvent } from "@/app/actions";
import { EventForm } from "@/components/event-form";
import { ConfirmButton } from "@/components/submit";
import { TopBar } from "@/components/nav";
import { Page } from "@/components/ui";
import { hm, ymd } from "@/lib/dates";

export default async function EditEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ duplicated?: string }> }) {
  const { id } = await params;
  const { duplicated } = await searchParams;
  const [e, operators] = await Promise.all([
    prisma.event.findUnique({ where: { id }, include: { customer: true } }),
    prisma.operator.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  if (!e) notFound();
  return (
    <>
      <TopBar title={`עריכה · ${e.customer.name}`} back={`/events/${id}`} />
      <Page className="max-w-2xl">
        {duplicated && <div className="rounded-2xl bg-violet-50 px-4 py-3 font-semibold text-zeldi-purple ring-1 ring-violet-200">✨ האירוע שוכפל! בדקי תאריך, שעה וסטטוס ושמרי.</div>}
        <EventForm action={updateEvent.bind(null, id)} event={e} operators={operators}
          defaults={{ date: ymd(e.startAt), startTime: hm(e.startAt), endTime: e.endAt ? hm(e.endAt) : "" }} />
        <ConfirmButton action={deleteEvent.bind(null, id)} message="למחוק את האירוע וכל התשלומים שלו?" className="btn-ghost w-full text-rose-600">
          <Trash2 className="h-4 w-4" />מחיקת אירוע
        </ConfirmButton>
      </Page>
    </>
  );
}
