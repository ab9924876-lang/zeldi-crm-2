// שכבת שליחת וואטסאפ – ידני (ברירת מחדל, חינמי) / Green API / WhatsApp Cloud API / mock
// ידני: ההודעה נכנסת לרשימת "הודעות לשליחה" בדף הבית, ובלחיצה נפתח וואטסאפ עם הטקסט מוכן.
import { toIntlPhone } from "./format";

export type SendResult = {
  provider: string;
  status: "SENT" | "FAILED" | "MOCK" | "TO_SEND";
  providerId?: string;
  error?: string;
};

export function whatsappProvider() {
  return (process.env.WHATSAPP_PROVIDER || "manual").toLowerCase();
}

export async function sendWhatsApp(phone: string, message: string): Promise<SendResult> {
  const provider = whatsappProvider();
  const to = toIntlPhone(phone);
  if (!/^\d{9,15}$/.test(to)) return { provider, status: "FAILED", error: `מספר טלפון לא תקין: ${phone}` };

  if (provider === "manual") return { provider, status: "TO_SEND" };
  try {
    if (provider === "greenapi") return await sendGreenApi(to, message);
    if (provider === "cloud") return await sendCloudApi(to, message);
    console.log(`[whatsapp:mock] -> ${to}\n${message}\n`);
    return { provider: "mock", status: "MOCK" };
  } catch (e) {
    return { provider, status: "FAILED", error: e instanceof Error ? e.message : String(e) };
  }
}

/** Green API – https://green-api.com/en/docs/api/sending/SendMessage/ */
async function sendGreenApi(to: string, message: string): Promise<SendResult> {
  const base = process.env.GREEN_API_URL || "https://api.green-api.com";
  const id = process.env.GREEN_API_INSTANCE_ID;
  const token = process.env.GREEN_API_TOKEN;
  if (!id || !token) return { provider: "greenapi", status: "FAILED", error: "חסרים GREEN_API_INSTANCE_ID / GREEN_API_TOKEN" };
  const res = await fetch(`${base}/waInstance${id}/sendMessage/${token}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chatId: `${to}@c.us`, message }),
  });
  const data = (await res.json().catch(() => ({}))) as { idMessage?: string; message?: string };
  if (!res.ok) return { provider: "greenapi", status: "FAILED", error: data.message || `HTTP ${res.status}` };
  return { provider: "greenapi", status: "SENT", providerId: data.idMessage };
}

/**
 * WhatsApp Cloud API (Meta).
 * שימו לב: הודעת טקסט חופשי נמסרת רק בתוך חלון 24 שעות מההודעה האחרונה של הלקוח.
 * מחוץ לחלון יש להשתמש בתבנית מאושרת (template) – ראו README.
 */
async function sendCloudApi(to: string, message: string): Promise<SendResult> {
  const id = process.env.WA_CLOUD_PHONE_NUMBER_ID;
  const token = process.env.WA_CLOUD_TOKEN;
  const v = process.env.WA_CLOUD_API_VERSION || "v21.0";
  if (!id || !token) return { provider: "cloud", status: "FAILED", error: "חסרים WA_CLOUD_PHONE_NUMBER_ID / WA_CLOUD_TOKEN" };
  const res = await fetch(`https://graph.facebook.com/${v}/${id}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: message, preview_url: true } }),
  });
  const data = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message: string } };
  if (!res.ok) return { provider: "cloud", status: "FAILED", error: data.error?.message || `HTTP ${res.status}` };
  return { provider: "cloud", status: "SENT", providerId: data.messages?.[0]?.id };
}
