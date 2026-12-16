import { createCustomer } from "@/app/actions";
import { CustomerForm } from "@/components/customer-form";
import { TopBar } from "@/components/nav";
import { Page } from "@/components/ui";

export const metadata = { title: "לקוח חדש" };

export default function NewCustomer() {
  return (
    <>
      <TopBar title="לקוח / ליד חדש" back="/customers" />
      <Page className="max-w-2xl"><CustomerForm action={createCustomer} /></Page>
    </>
  );
}
