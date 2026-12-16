export const ils = (n: number) =>
  "₪" + new Intl.NumberFormat("he-IL", { maximumFractionDigits: 0 }).format(Math.round(n));

/** מספר טלפון ישראלי -> 9725XXXXXXXX */
export function toIntlPhone(raw: string): string {
  let p = (raw || "").replace(/[^\d+]/g, "");
  if (p.startsWith("+")) p = p.slice(1);
  if (p.startsWith("00")) p = p.slice(2);
  if (p.startsWith("0")) p = "972" + p.slice(1);
  return p;
}

export const telHref = (p: string) => `tel:${(p || "").replace(/[^\d+]/g, "")}`;
export const waHref = (p: string, text?: string) =>
  `https://wa.me/${toIntlPhone(p)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const prettyPhone = (p: string) => {
  const d = (p || "").replace(/\D/g, "");
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return p;
};

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}
