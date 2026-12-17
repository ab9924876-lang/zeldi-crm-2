"use client";

// ייבוא מלידמי מתוך ההגדרות: בוחרים את הקובץ, רואים סיכום, ומאשרים
import { useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { importLeadmeAction } from "@/app/actions";

type Summary = Awaited<ReturnType<typeof importLeadmeAction>>;

export function LeadmeImport() {
  const [text, setText] = useState<string | null>(null);
  const [res, setRes] = useState<Summary | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  const pick = async (f?: File) => {
    if (!f) return;
    const t = await f.text();
    setText(t); setDone(false);
    start(async () => setRes(await importLeadmeAction(t, false)));
  };

  return (
    <div className="card space-y-3 p-4 text-[15px]">
      <p className="text-zeldi-purple/70">מעלים את הקובץ שהורד מלידמי. קודם מוצג סיכום, ורק אחרי אישור הנתונים נכנסים. ייבוא חוזר מחליף רק את מה שיובא בעבר מלידמי.</p>
      <label className="btn-soft h-12 w-full cursor-pointer">
        <Upload className="h-5 w-5" />בחירת קובץ מלידמי
        <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      {pending && <div className="text-zeldi-purple/60">עובד על זה…</div>}
      {res && "error" in res && <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">{res.error}</div>}
      {res && "summary" in res && (
        <div className="space-y-1 rounded-2xl bg-zeldi-mist p-3">
          <div>לקוחות: <b>{res.summary.customers}</b></div>
          <div>אירועים: <b>{res.summary.events}</b></div>
          <div>עסקאות: <b>{res.summary.deals}</b> (כפילויות שהוסרו: {res.summary.duplicates})</div>
          <div>סה״כ שולם: <b>{res.summary.totalPaid}</b></div>
          <div>חובות ב-18 החודשים האחרונים: <b>{res.summary.debtRecent}</b> ({res.summary.debtRecentCount} אירועים)</div>
          {done ? <div className="pt-2 font-bold text-emerald-700">הייבוא הסתיים. {res.written} לקוחות נכנסו למערכת.</div> : (
            <button className="btn-primary mt-2 h-12 w-full" disabled={pending || !text}
              onClick={() => start(async () => { const r = await importLeadmeAction(text!, true); setRes(r); setDone(!("error" in r)); })}>
              אישור – להכניס למערכת
            </button>
          )}
        </div>
      )}
    </div>
  );
}
