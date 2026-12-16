import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { deleteCustomer, updateCustomer } from "@/app/actions";
import { CustomerForm } from "@/components/customer-form";
import { ConfirmButton } from "@/components/submit";
import { TopBar } from "@/components/nav";
import { Page } from "@/components/ui";

export default async function EditCustomer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await prisma.customer.findUnique({ where: { id } });
  if (!c) notFound();
  return (
    <>
      <TopBar title={`עריכת ${c.name}`} back={`/customers/${id}`} />
      <Page className="max-w-2xl">
        <CustomerForm action={updateCustomer.bind(null, id)} c={c} />
        <ConfirmButton action={deleteCustomer.bind(null, id)} message="למחוק את הלקוח וכל האירועים שלו? אין דרך חזרה." className="btn-ghost w-full text-rose-600">
          <Trash2 className="h-4 w-4" />מחיקת לקוח
        </ConfirmButton>
      </Page>
    </>
  );
}
