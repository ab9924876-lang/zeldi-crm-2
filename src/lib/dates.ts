import { TZDate } from "@date-fns/tz";
import { addDays, format, startOfDay, startOfWeek, startOfMonth, endOfMonth, endOfWeek } from "date-fns";

export const TZ = "Asia/Jerusalem";

/** עכשיו, כשעון ישראל */
export const nowIL = () => new TZDate(Date.now(), TZ);
export const toIL = (d: Date | string | number) => new TZDate(new Date(d).getTime(), TZ);

/** "2026-12-24" + "17:30" (שעון ישראל) -> Date (UTC) */
export function fromILInput(date: string, time?: string | null): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = (time || "00:00").split(":").map(Number);
  return new Date(new TZDate(y, m - 1, d, hh, mm, 0, TZ).getTime());
}

export const ymd = (d: Date) => format(toIL(d), "yyyy-MM-dd");
export const hm = (d: Date) => format(toIL(d), "HH:mm");

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("he-IL", { timeZone: TZ, ...opts });
export const fmtDate = (d: Date) => fmt({ weekday: "short", day: "numeric", month: "numeric", year: "2-digit" }).format(d);
export const fmtDateLong = (d: Date) => fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
export const fmtDayMonth = (d: Date) => fmt({ day: "numeric", month: "long" }).format(d);
export const fmtWeekday = (d: Date) => fmt({ weekday: "long" }).format(d);
export const fmtMonthTitle = (d: Date) => fmt({ month: "long", year: "numeric" }).format(d);
export const fmtDateTime = (d: Date) => fmt({ day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);

/** מספר ימים קלנדריים (שעון ישראל) מ-a עד b */
export function dayDiff(a: Date, b: Date) {
  const da = startOfDay(toIL(a)).getTime();
  const db = startOfDay(toIL(b)).getTime();
  return Math.round((db - da) / 86400000);
}

/** גבולות טווח בשעון ישראל, מוחזרים כ-Date של UTC לשאילתות */
export function rangeFor(view: "month" | "week" | "day" | "list", anchor: Date) {
  const a = toIL(anchor);
  if (view === "day") return { from: startOfDay(a), to: addDays(startOfDay(a), 1) };
  if (view === "week") {
    const s = startOfWeek(a, { weekStartsOn: 0 });
    return { from: s, to: addDays(s, 7) };
  }
  if (view === "list") return { from: startOfDay(a), to: addDays(startOfDay(a), 30) };
  const s = startOfWeek(startOfMonth(a), { weekStartsOn: 0 });
  const e = addDays(endOfWeek(endOfMonth(a), { weekStartsOn: 0 }), 1);
  return { from: startOfDay(s), to: startOfDay(e) };
}

export function parseAnchor(s?: string) {
  if (s && /^\d{4}-\d{2}-\d{2}$/.test(s)) return fromILInput(s, "12:00");
  return new Date();
}
