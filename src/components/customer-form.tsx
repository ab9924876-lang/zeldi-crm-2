import type { Customer } from "@prisma/client";
import { CUSTOMER_KINDS, CUSTOMER_STAGES } from "@/lib/constants";
import { Submit } from "./submit";

export function CustomerForm({ action, c }: { action: (f: FormData) => Promise<void>; c?: Customer }) {
  return (
    <form action={action} className="card space-y-4 p-5">
      <div>
        <label className="label">שם הלקוח / המוסד *</label>
        <input name="name" required defaultValue={c?.name} className="input" placeholder="לדוגמה: בי״ס אורט / משפחת כהן" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">טלפון *</label>
          <input name="phone" required type="tel" inputMode="tel" dir="ltr" defaultValue={c?.phone} className="input text-right" placeholder="050-0000000" />
        </div>
        <div>
          <label className="label">טלפון נוסף</label>
          <input name="phone2" type="tel" inputMode="tel" dir="ltr" defaultValue={c?.phone2 ?? ""} className="input text-right" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">סוג לקוח</label>
          <select name="kind" defaultValue={c?.kind ?? "PRIVATE"} className="input">
            {Object.entries(CUSTOMER_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="label">שלב</label>
          <select name="stage" defaultValue={c?.stage ?? "LEAD"} className="input">
            {Object.entries(CUSTOMER_STAGES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">איש/אשת קשר</label>
          <input name="contactName" defaultValue={c?.contactName ?? ""} className="input" placeholder="רכזת חברתית…" />
        </div>
        <div>
          <label className="label">מוסד / ארגון</label>
          <input name="organization" defaultValue={c?.organization ?? ""} className="input" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">עיר</label>
          <input name="city" defaultValue={c?.city ?? ""} className="input" />
        </div>
        <div>
          <label className="label">מקור ליד</label>
          <input name="leadSource" list="sources" defaultValue={c?.leadSource ?? ""} className="input" />
          <datalist id="sources">{["אינסטגרם", "פייסבוק", "המלצה", "גוגל", "וואטסאפ", "לקוח חוזר"].map((s) => <option key={s} value={s} />)}</datalist>
        </div>
      </div>
      <div>
        <label className="label">אימייל</label>
        <input name="email" type="email" dir="ltr" defaultValue={c?.email ?? ""} className="input text-right" />
      </div>
      <div>
        <label className="label">הערות</label>
        <textarea name="notes" rows={3} defaultValue={c?.notes ?? ""} className="input" />
      </div>
      <Submit className="w-full">{c ? "שמירת שינויים" : "יצירת לקוח"}</Submit>
    </form>
  );
}
