"use client";
import { useMemo, useState } from "react";
import type { Event, Operator } from "@prisma/client";
import { ACTIVITY_TYPES, CUSTOMER_KINDS, EVENT_STATUS, PAYMENT_METHODS } from "@/lib/constants";
import { cn } from "@/lib/format";
import { Submit } from "./submit";
import { ActivityIcon } from "./ui";

type Cust = { id: string; name: string; phone: string };

export function EventForm({
  action,
  event,
  customers,
  operators,
  defaultCustomerId,
  defaults,
}: {
  action: (f: FormData) => Promise<void>;
  event?: Event;
  customers?: Cust[];
  operators: Operator[];
  defaultCustomerId?: string;
  defaults: { date: string; startTime: string; endTime: string };
}) {
  const [mode, setMode] = useState<"existing" | "new">(customers?.length ? "existing" : "new");
  const [q, setQ] = useState("");
  const [customerId, setCustomerId] = useState(defaultCustomerId ?? "");
  const [type, setType] = useState(event?.activityType ?? "JUMP_SHOES");
  const [status, setStatus] = useState(event?.status ?? "TENTATIVE");
  const selected = customers?.find((c) => c.id === customerId);
  const matches = useMemo(
    () => (q ? customers?.filter((c) => c.name.includes(q) || c.phone.replace(/\D/g, "").includes(q.replace(/\D/g, "") || "~")) : customers)?.slice(0, 6) ?? [],
    [q, customers]
  );

  return (
    <form action={action} className="space-y-4">
      {customers && (
        <div className="card space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-zeldi-purple">לקוח</h3>
            <div className="flex rounded-full bg-zeldi-mist p-1 text-sm font-semibold">
              {(["existing", "new"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded-full px-3 py-1", mode === m ? "bg-white text-zeldi-purple shadow" : "text-zeldi-purple/50")}>
                  {m === "existing" ? "קיים" : "חדש"}
                </button>
              ))}
            </div>
          </div>
          {mode === "existing" ? (
            <>
              <input type="hidden" name="customerId" value={customerId} />
              {selected ? (
                <div className="flex items-center justify-between rounded-2xl bg-zeldi-mist px-4 py-3">
                  <div><div className="font-bold">{selected.name}</div><div className="text-sm text-zeldi-purple/60" dir="ltr">{selected.phone}</div></div>
                  <button type="button" className="text-sm font-semibold text-zeldi-mauve" onClick={() => setCustomerId("")}>החלפה</button>
                </div>
              ) : (
                <>
                  <input className="input" placeholder="חיפוש לפי שם או טלפון…" value={q} onChange={(e) => setQ(e.target.value)} />
                  <div className="divide-y divide-zeldi-line overflow-hidden rounded-2xl ring-1 ring-zeldi-line">
                    {matches.map((c) => (
                      <button type="button" key={c.id} onClick={() => setCustomerId(c.id)} className="flex w-full justify-between px-4 py-3 text-right hover:bg-zeldi-mist">
                        <span className="font-semibold">{c.name}</span><span className="text-sm text-zeldi-purple/50" dir="ltr">{c.phone}</span>
                      </button>
                    ))}
                    {!matches.length && <div className="px-4 py-3 text-sm text-zeldi-purple/50">לא נמצא – עברו ל&quot;חדש&quot;</div>}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <input name="newCustomerName" className="input col-span-2" placeholder="שם הלקוח / המוסד" required />
              <input name="newCustomerPhone" className="input text-right" dir="ltr" type="tel" inputMode="tel" placeholder="טלפון" required />
              <select name="newCustomerKind" className="input">{Object.entries(CUSTOMER_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </div>
          )}
        </div>
      )}

      <div className="card space-y-4 p-5">
        <h3 className="font-display font-bold text-zeldi-purple">מה עושים?</h3>
        <input type="hidden" name="activityType" value={type} />
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(ACTIVITY_TYPES).map(([k, a]) => (
            <button key={k} type="button" onClick={() => setType(k)}
              className={cn("flex flex-col items-center gap-1 rounded-2xl px-1 py-3 text-[12px] font-semibold ring-1 transition", type === k ? "text-white ring-transparent" : "bg-zeldi-mist text-zeldi-purple ring-zeldi-line")}
              style={type === k ? { background: a.color } : undefined}>
              <ActivityIcon type={k} className="h-6 w-6" />{a.label}
            </button>
          ))}
        </div>
        <div>
          <label className="label">פירוט ציוד / הפעלה</label>
          <input name="equipmentDetails" defaultValue={event?.equipmentDetails ?? ""} className="input" placeholder="השכרת 40 זוגות נעלי קפיצה כולל משלוח" />
        </div>
        <div>
          <label className="label">כמות משתתפים</label>
          <input name="participants" type="number" inputMode="numeric" defaultValue={event?.participants ?? ""} className="input" />
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <h3 className="font-display font-bold text-zeldi-purple">מתי ואיפה?</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="col-span-2 sm:col-span-1">
            <label className="label">תאריך *</label>
            <input name="date" type="date" required defaultValue={defaults.date} className="input" />
          </div>
          <div>
            <label className="label">שעת התחלה</label>
            <input name="startTime" type="time" defaultValue={defaults.startTime} className="input" />
          </div>
          <div>
            <label className="label">שעת סיום</label>
            <input name="endTime" type="time" defaultValue={defaults.endTime} className="input" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="label">כתובת</label>
            <input name="address" defaultValue={event?.address ?? ""} className="input" />
          </div>
          <div>
            <label className="label">עיר</label>
            <input name="city" defaultValue={event?.city ?? ""} className="input" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">איש קשר בשטח</label>
            <input name="siteContactName" defaultValue={event?.siteContactName ?? ""} className="input" />
          </div>
          <div>
            <label className="label">טלפון בשטח</label>
            <input name="siteContactPhone" type="tel" dir="ltr" defaultValue={event?.siteContactPhone ?? ""} className="input text-right" />
          </div>
        </div>
        <div>
          <label className="label">מפעילה</label>
          <select name="operatorId" defaultValue={event?.operatorId ?? ""} className="input">
            <option value="">— לא שובצה —</option>
            {operators.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <h3 className="font-display font-bold text-zeldi-purple">סטטוס וכסף</h3>
        <input type="hidden" name="status" value={status} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.entries(EVENT_STATUS).map(([k, s]) => (
            <button key={k} type="button" onClick={() => setStatus(k)}
              className={cn("h-11 rounded-2xl text-sm font-semibold ring-1", status === k ? "bg-zeldi-purple text-white ring-zeldi-purple" : "bg-zeldi-mist text-zeldi-purple ring-zeldi-line")}>{s.label}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">מחיר סופי (₪)</label>
            <input name="price" type="number" inputMode="numeric" defaultValue={event?.price ?? ""} className="input" />
          </div>
          {!event ? (
            <div>
              <label className="label">מקדמה ששולמה (₪)</label>
              <input name="deposit" type="number" inputMode="numeric" className="input" />
              <select name="depositMethod" className="sr-only" defaultValue="TRANSFER">{Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </div>
          ) : (
            <div>
              <label className="label">תנאי תשלום</label>
              <input name="paymentDue" defaultValue={event?.paymentDue ?? ""} className="input" placeholder="שוטף+30 / בשטח" />
            </div>
          )}
        </div>
        <div>
          <label className="label">דגשים ללקוח (נכנס להודעת התזכורת)</label>
          <textarea name="clientNotes" rows={3} defaultValue={event?.clientNotes ?? ""} className="input" placeholder="ריק = דגשי ברירת המחדל מההגדרות" />
        </div>
        <div>
          <label className="label">הערות פנימיות</label>
          <textarea name="notes" rows={2} defaultValue={event?.notes ?? ""} className="input" />
        </div>
        <label className="flex items-center gap-3 rounded-2xl bg-zeldi-mist px-4 py-3 font-semibold">
          <input type="checkbox" name="autoMessages" defaultChecked={event?.autoMessages ?? true} className="h-5 w-5 accent-zeldi-purple" />
          שליחת הודעות וואטסאפ אוטומטיות לאירוע הזה
        </label>
      </div>

      <Submit className="h-14 w-full bg-hero text-lg">{event ? "שמירת אירוע" : "יצירת אירוע"}</Submit>
    </form>
  );
}
