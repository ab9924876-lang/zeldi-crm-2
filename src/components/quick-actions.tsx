"use client";
import { useState, useTransition } from "react";
import { CheckCircle2, MessageCircle, Copy, Send, ExternalLink } from "lucide-react";
import { duplicateEvent, logManualSent, markPaid, previewMessage, sendManualMessage } from "@/app/actions";
import { PAYMENT_METHODS } from "@/lib/constants";
import { ils, waHref, cn } from "@/lib/format";
import { Sheet } from "./sheet";

const TEMPLATE_CHOICES = [
  { key: "REMINDER_BEFORE", label: "תזכורת לאירוע" },
  { key: "THANKS_PAYMENT", label: "תודה וגבייה" },
  { key: "PAYMENT_FOLLOWUP", label: "תזכורת תשלום" },
  { key: "MANUAL_REMINDER", label: "הודעה כללית" },
];

export function QuickActions({ eventId, balance, compact = false }: { eventId: string; balance: number; compact?: boolean }) {
  const [sheet, setSheet] = useState<null | "paid" | "wa" | "dup">(null);
  const [pending, start] = useTransition();
  const [method, setMethod] = useState("TRANSFER");
  const [tpl, setTpl] = useState(balance > 0 ? "PAYMENT_FOLLOWUP" : "REMINDER_BEFORE");
  const [text, setText] = useState("");
  const [phone, setPhone] = useState("");
  const [autoSend, setAutoSend] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [dupDate, setDupDate] = useState("");

  const loadTemplate = (key: string) => {
    setTpl(key);
    setResult(null);
    start(async () => {
      const r = await previewMessage(eventId, key);
      setText(r.text);
      setPhone(r.phone);
      setAutoSend(r.autoSend);
    });
  };

  const btn = compact ? "btn-soft h-10 px-3 text-sm flex-1" : "btn-soft flex-1 flex-col h-auto py-3 gap-1 text-[13px]";

  return (
    <>
      <div className="flex gap-2">
        <button className={cn(btn, balance <= 0 && "opacity-40")} disabled={balance <= 0} onClick={() => setSheet("paid")}>
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />סמן כשולם
        </button>
        <button className={btn} onClick={() => { setSheet("wa"); loadTemplate(tpl); }}>
          <MessageCircle className="h-5 w-5 text-[#1fae55]" />תזכורת וואטסאפ
        </button>
        <button className={btn} onClick={() => setSheet("dup")}>
          <Copy className="h-5 w-5 text-zeldi-mauve" />שכפל אירוע
        </button>
      </div>

      <Sheet open={sheet === "paid"} onClose={() => setSheet(null)} title="סימון כשולם">
        <p className="mb-4 text-zeldi-purple/70">יירשם תשלום על היתרה המלאה: <b className="text-zeldi-purple">{ils(balance)}</b></p>
        <label className="label">אמצעי תשלום</label>
        <div className="mb-5 grid grid-cols-3 gap-2">
          {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
            <button key={k} type="button" onClick={() => setMethod(k)}
              className={cn("h-11 rounded-2xl text-sm font-semibold ring-1", method === k ? "bg-zeldi-purple text-white ring-zeldi-purple" : "bg-zeldi-mist text-zeldi-purple ring-zeldi-line")}>{v}</button>
          ))}
        </div>
        <button className="btn-primary w-full" disabled={pending} onClick={() => start(async () => { await markPaid(eventId, method); setSheet(null); })}>
          {pending ? "שומרת…" : "אישור – שולם במלואו"}
        </button>
      </Sheet>

      <Sheet open={sheet === "wa"} onClose={() => setSheet(null)} title="שליחת הודעת וואטסאפ">
        <div className="no-scrollbar -mx-1 mb-3 flex gap-2 overflow-x-auto px-1">
          {TEMPLATE_CHOICES.map((t) => (
            <button key={t.key} onClick={() => loadTemplate(t.key)}
              className={cn("chip h-8 px-3 text-sm", tpl === t.key ? "bg-zeldi-purple text-white ring-zeldi-purple" : "bg-zeldi-mist text-zeldi-purple ring-zeldi-line")}>{t.label}</button>
          ))}
        </div>
        <textarea className="input min-h-[260px] text-[15px]" value={text} onChange={(e) => setText(e.target.value)} placeholder={pending ? "טוענת…" : ""} />
        {result && <div className={cn("mt-3 rounded-2xl px-4 py-2 text-sm font-semibold", result.startsWith("✓") ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>{result}</div>}
        {!autoSend ? (
          <a className={cn("btn-wa mt-4 w-full", (!phone || !text) && "pointer-events-none opacity-50")} href={phone ? waHref(phone, text) : "#"} target="_blank" rel="noreferrer"
            onClick={() => { const t = text; start(async () => { await logManualSent(eventId, t); setResult("✓ נפתח בוואטסאפ ונרשם ביומן"); }); }}>
            <Send className="h-4 w-4" />פתיחה בוואטסאפ ושליחה
          </a>
        ) : (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="btn-wa" disabled={pending || !text}
            onClick={() => start(async () => {
              const r = await sendManualMessage(eventId, text);
              setResult(r.status === "FAILED" ? `שליחה נכשלה: ${r.error}` : r.status === "MOCK" ? "✓ נרשם (מצב בדיקה – לא נשלח באמת)" : "✓ נשלח בהצלחה");
            })}>
            <Send className="h-4 w-4" />שליחה אוטומטית
          </button>
          <a className="btn-soft" href={phone ? waHref(phone, text) : "#"} target="_blank" rel="noreferrer">
            <ExternalLink className="h-4 w-4" />פתיחה בוואטסאפ
          </a>
        </div>
        )}
      </Sheet>

      <Sheet open={sheet === "dup"} onClose={() => setSheet(null)} title="שכפול אירוע">
        <p className="mb-4 text-zeldi-purple/70">כל הפרטים יועתקו לאירוע חדש בסטטוס &quot;שריון זמני&quot; (ללא תשלומים).</p>
        <label className="label">תאריך לאירוע החדש</label>
        <input type="date" className="input mb-5" value={dupDate} onChange={(e) => setDupDate(e.target.value)} />
        <button className="btn-primary w-full" disabled={pending} onClick={() => start(() => duplicateEvent(eventId, dupDate || undefined))}>
          {pending ? "משכפלת…" : dupDate ? "שכפול לתאריך שנבחר" : "שכפול (שבוע קדימה)"}
        </button>
      </Sheet>
    </>
  );
}
