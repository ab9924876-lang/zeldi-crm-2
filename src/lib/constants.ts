// כל הרשימות הקבועות של המערכת, עם תוויות בעברית וצבעים

export const ACTIVITY_TYPES = {
  DRUMS: { label: "סדנת תיפוף", emoji: "🥁", color: "#4D2A7C" },
  ULTRA: { label: "אולטרה", emoji: "⚡", color: "#E0389A" },
  BOUNCY: { label: "מקפצות ענק", emoji: "🏰", color: "#F28A3C" },
  JUMP_SHOES: { label: "השכרת נעלי קפיצה", emoji: "👟", color: "#AC5081" },
  SCHOOL: { label: "הפעלה לבית ספר", emoji: "🏫", color: "#2E8FA0" },
  SEMINAR: { label: "הפעלה לסמינר", emoji: "🎓", color: "#A265A8" },
  PRIVATE: { label: "אירוע פרטי", emoji: "🎉", color: "#C2457E" },
  DANCE: { label: "הרקדה", emoji: "💃", color: "#7A3FB8" },
  OTHER: { label: "אחר", emoji: "⭐", color: "#8A7A9C" },
} as const;
export type ActivityType = keyof typeof ACTIVITY_TYPES;

export const EVENT_STATUS = {
  TENTATIVE: { label: "שריון זמני", cls: "bg-amber-50 text-amber-800 ring-amber-200", dot: "#F5C04A" },
  CONFIRMED: { label: "סגור ומאושר", cls: "bg-violet-50 text-zeldi-purple ring-violet-200", dot: "#4D2A7C" },
  COMPLETED: { label: "הסתיים", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "#2E8FA0" },
  CANCELLED: { label: "בוטל", cls: "bg-gray-100 text-gray-500 ring-gray-200 line-through", dot: "#9CA3AF" },
} as const;
export type EventStatus = keyof typeof EVENT_STATUS;

export const PAYMENT_STATUS = {
  PAID: { label: "שולם", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  PARTIAL: { label: "שולם חלקית", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  UNPAID: { label: "לא שולם", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
  NONE: { label: "ללא חיוב", cls: "bg-gray-50 text-gray-500 ring-gray-200" },
} as const;
export type PaymentStatus = keyof typeof PAYMENT_STATUS;

export const PAYMENT_METHODS = {
  TRANSFER: "העברה בנקאית",
  BIT: "ביט",
  PAYBOX: "פייבוקס",
  CASH: "מזומן",
  CHECK: "צ'ק",
  CREDIT: "אשראי",
} as const;

export const CUSTOMER_KINDS = {
  PRIVATE: "פרטי",
  SCHOOL: "בית ספר",
  SEMINAR: "סמינר",
  INSTITUTION: "מוסד / מתנ\"ס",
  COMPANY: "חברה",
  COMMUNITY: "קהילה / רשות",
} as const;

export const CUSTOMER_STAGES = {
  LEAD: { label: "ליד", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  CUSTOMER: { label: "לקוח", cls: "bg-violet-50 text-zeldi-purple ring-violet-200" },
  INACTIVE: { label: "לא פעיל", cls: "bg-gray-100 text-gray-500 ring-gray-200" },
} as const;

export const TRIGGERS = {
  REMINDER_BEFORE: "תזכורת לפני האירוע",
  THANKS_PAYMENT: "תודה וגבייה",
  PAYMENT_FOLLOWUP: "תזכורת תשלום עדינה",
  MANUAL: "שליחה ידנית",
} as const;
export type TriggerKey = keyof typeof TRIGGERS;

export const BUSINESS = {
  name: "זלדי – ככה עושים שמח",
  site: "zeldi.co.il",
  email: "info@zeldi.co.il",
  phone: "055.689.6770",
};
