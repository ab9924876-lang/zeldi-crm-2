"use client";
import { useRef, useState, useTransition } from "react";
import type { MessageTemplate } from "@prisma/client";
import { updateTemplate } from "@/app/actions";
import { cn } from "@/lib/format";

export function TemplateEditor({ t, vars, sample, timing }: { t: MessageTemplate; vars: [string, string][]; sample: Record<string, string>; timing: string }) {
  const [body, setBody] = useState(t.body);
  const [preview, setPreview] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLTextAreaElement>(null);
  const isAuto = t.key !== "MANUAL_REMINDER";

  const insert = (k: string) => {
    const el = ref.current;
    const token = `{{${k}}}`;
    if (!el) return setBody((b) => b + token);
    const s = el.selectionStart, e = el.selectionEnd;
    const next = body.slice(0, s) + token + body.slice(e);
    setBody(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + token.length, s + token.length); });
  };
  const rendered = body.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (m, k: string) => sample[k] ?? m);

  return (
    <form
      action={(f) => start(async () => { await updateTemplate(t.key, f); setSaved(true); setTimeout(() => setSaved(false), 2000); })}
      className="card space-y-3 p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-zeldi-purple">{t.name}</h3>
          <p className="text-sm text-zeldi-purple/60">{timing}</p>
        </div>
        {isAuto && (
          <label className="relative inline-flex cursor-pointer items-center">
            <input type="checkbox" name="active" defaultChecked={t.active} className="peer sr-only" />
            <span className="h-7 w-12 rounded-full bg-gray-200 transition peer-checked:bg-zeldi-purple" />
            <span className="absolute right-1 top-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:-translate-x-5" />
          </label>
        )}
        {!isAuto && <input type="hidden" name="active" value="on" />}
      </div>

      {isAuto ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">{t.key === "REMINDER_BEFORE" ? "ימים לפני האירוע" : t.key === "THANKS_PAYMENT" ? "ימים אחרי האירוע" : "ימים אחרי הודעת התודה"}</label>
            <input name="offsetDays" type="number" min={t.key === "REMINDER_BEFORE" || t.key === "THANKS_PAYMENT" ? 1 : 0} defaultValue={t.offsetDays} className="input" />
          </div>
          <div>
            <label className="label">שעת שליחה</label>
            <select name="sendHour" defaultValue={t.sendHour} className="input">
              {Array.from({ length: 16 }, (_, i) => i + 7).map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}
            </select>
          </div>
        </div>
      ) : (<><input type="hidden" name="offsetDays" value={0} /><input type="hidden" name="sendHour" value={10} /></>)}

      <div className="flex rounded-full bg-zeldi-mist p-1 text-sm font-semibold">
        <button type="button" onClick={() => setPreview(false)} className={cn("flex-1 rounded-full py-1.5", !preview ? "bg-white text-zeldi-purple shadow" : "text-zeldi-purple/50")}>עריכה</button>
        <button type="button" onClick={() => setPreview(true)} className={cn("flex-1 rounded-full py-1.5", preview ? "bg-white text-zeldi-purple shadow" : "text-zeldi-purple/50")}>תצוגה מקדימה</button>
      </div>

      <textarea ref={ref} name="body" value={body} onChange={(e) => setBody(e.target.value)} rows={12} className={cn("input text-[15px]", preview && "hidden")} />
      {preview && (
        <div className="rounded-2xl bg-[#EFEAE2] p-3">
          <div className="mr-auto max-w-[88%] whitespace-pre-line rounded-2xl rounded-tl-sm bg-[#D9FDD3] p-3 text-[15px] shadow-sm">{rendered}</div>
        </div>
      )}

      {!preview && (
        <div>
          <div className="mb-1.5 text-xs font-semibold text-zeldi-purple/55">הוספת משתנה (לחיצה מוסיפה במקום הסמן)</div>
          <div className="flex flex-wrap gap-1.5">
            {vars.map(([k, d]) => (
              <button key={k} type="button" title={d} onClick={() => insert(k)} className="chip h-7 bg-zeldi-mist text-zeldi-purple ring-zeldi-line hover:bg-violet-100">{d}</button>
            ))}
          </div>
        </div>
      )}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "שומרת…" : saved ? "נשמר ✓" : "שמירת תבנית"}</button>
    </form>
  );
}
