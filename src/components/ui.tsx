import Link from "next/link";
import { Phone, MessageCircle, Drum, Zap, Castle, Footprints, School, GraduationCap, PartyPopper, Music, Sparkles, FileSpreadsheet, type LucideIcon } from "lucide-react";
import { ACTIVITY_TYPES, EVENT_STATUS, PAYMENT_STATUS, type ActivityType, type EventStatus, type PaymentStatus } from "@/lib/constants";
import { cn, telHref, waHref } from "@/lib/format";

export function StatusChip({ status }: { status: string }) {
  const s = EVENT_STATUS[status as EventStatus] ?? EVENT_STATUS.TENTATIVE;
  return <span className={cn("chip", s.cls)}><span className="h-1.5 w-1.5 rounded-full" style={{ background: s.dot }} />{s.label}</span>;
}

export function PayChip({ status, className }: { status: PaymentStatus; className?: string }) {
  const s = PAYMENT_STATUS[status];
  return <span className={cn("chip", s.cls, className)}>{s.label}</span>;
}

const ACTIVITY_ICONS: Record<ActivityType, LucideIcon> = {
  DRUMS: Drum,
  ULTRA: Zap,
  BOUNCY: Castle,
  JUMP_SHOES: Footprints,
  SCHOOL: School,
  SEMINAR: GraduationCap,
  PRIVATE: PartyPopper,
  DANCE: Music,
  OTHER: Sparkles,
};

/** כפתור הורדה לאקסל */
export function ExportButton({ kind, label }: { kind: "customers" | "events" | "debts"; label?: string }) {
  if (label) {
    return (
      <a href={`/api/export/${kind}`} download className="btn-soft h-12 w-full justify-start px-4 text-sm">
        <FileSpreadsheet className="h-5 w-5 text-emerald-600" />{label}
      </a>
    );
  }
  return (
    <a href={`/api/export/${kind}`} download aria-label="הורדה לאקסל" title="הורדה לאקסל"
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-emerald-600 ring-1 ring-zeldi-line hover:bg-zeldi-mist">
      <FileSpreadsheet className="h-5 w-5" />
    </a>
  );
}

/** ציור נקי לכל סוג הפעלה (במקום אימוג'י) */
export function ActivityIcon({ type, className }: { type: string; className?: string }) {
  const Icon = ACTIVITY_ICONS[type as ActivityType] ?? Sparkles;
  return <Icon className={cn("shrink-0", className)} strokeWidth={2.2} aria-hidden />;
}

export function ActivityTag({ type, className }: { type: string; className?: string }) {
  const a = ACTIVITY_TYPES[type as ActivityType] ?? ACTIVITY_TYPES.OTHER;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-semibold", className)} style={{ color: a.color }}>
      <ActivityIcon type={type} className="h-3.5 w-3.5" />{a.label}
    </span>
  );
}

export function CallWaButtons({ phone, size = "md", text }: { phone: string; size?: "sm" | "md"; text?: string }) {
  const s = size === "sm" ? "h-10 w-10" : "h-12 w-12";
  return (
    <div className="flex gap-2">
      <a href={telHref(phone)} aria-label="חיוג" className={cn("grid place-items-center rounded-full bg-zeldi-purple text-white shadow-sm active:scale-95", s)}>
        <Phone className="h-5 w-5" />
      </a>
      <a href={waHref(phone, text)} target="_blank" rel="noreferrer" aria-label="וואטסאפ" className={cn("grid place-items-center rounded-full bg-[#25D366] text-white shadow-sm active:scale-95", s)}>
        <MessageCircle className="h-5 w-5" />
      </a>
    </div>
  );
}

export function Section({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-lg font-bold text-zeldi-purple">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children, href, cta }: { children: React.ReactNode; href?: string; cta?: string }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-8 text-center text-zeldi-purple/60">
      <svg className="h-8 w-8 text-zeldi-star" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.6 6.3L21 9l-5 4.4L17.5 20 12 16.6 6.5 20 8 13.4 3 9l6.4-.7z" /></svg>
      <div>{children}</div>
      {href && <Link href={href} className="btn-soft">{cta}</Link>}
    </div>
  );
}

export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto max-w-5xl space-y-6 px-4 pt-4 lg:px-8", className)}>{children}</div>;
}

export function Stat({ label, value, tone = "purple", href }: { label: string; value: React.ReactNode; tone?: "purple" | "mauve" | "orange" | "teal"; href?: string }) {
  const colors = { purple: "text-zeldi-purple", mauve: "text-zeldi-mauve", orange: "text-zeldi-orange", teal: "text-zeldi-teal" };
  const inner = (
    <div className="card h-full p-4">
      <div className="text-xs font-semibold text-zeldi-purple/55">{label}</div>
      <div className={cn("mt-1 font-display text-2xl font-extrabold", colors[tone])}>{value}</div>
    </div>
  );
  return href ? <Link href={href} className="block">{inner}</Link> : inner;
}
