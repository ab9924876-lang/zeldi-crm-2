// חיבור עתידי להפקת חשבוניות/קבלות – סאמיט (Sumit / OfficeGuy) או iCount.
// הממשק קבוע; כדי להפעיל, ממשו את createReceipt בספק הרלוונטי והגדירו INVOICE_PROVIDER ב-.env.

export type ReceiptInput = {
  customer: { name: string; email?: string | null; phone: string };
  amount: number;
  description: string;
  method: string;
  date: Date;
};
export type ReceiptResult = { number: string; url?: string; externalId: string };

export interface InvoiceProvider {
  name: string;
  isConfigured(): boolean;
  createReceipt(input: ReceiptInput): Promise<ReceiptResult>;
}

const sumit: InvoiceProvider = {
  name: "sumit",
  isConfigured: () => !!(process.env.SUMIT_COMPANY_ID && process.env.SUMIT_API_KEY),
  async createReceipt() {
    // TODO: POST https://api.sumit.co.il/accounting/documents/create/
    // Credentials: { CompanyID, APIKey }, Details: { Type: 1 (קבלה) / 320 (חשבונית מס קבלה), Customer, ... }, Items, Payments
    throw new Error("החיבור לסאמיט עדיין לא הופעל");
  },
};

const icount: InvoiceProvider = {
  name: "icount",
  isConfigured: () => !!(process.env.ICOUNT_COMPANY_ID && process.env.ICOUNT_USER && process.env.ICOUNT_PASS),
  async createReceipt() {
    // TODO: POST https://api.icount.co.il/api/v3.php/doc/create  { cid, user, pass, doctype: "receipt", client_name, ... }
    throw new Error("החיבור ל-iCount עדיין לא הופעל");
  },
};

export function invoiceProvider(): InvoiceProvider | null {
  const p = (process.env.INVOICE_PROVIDER || "none").toLowerCase();
  const prov = p === "sumit" ? sumit : p === "icount" ? icount : null;
  return prov && prov.isConfigured() ? prov : null;
}
