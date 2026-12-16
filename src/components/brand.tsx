import Image from "next/image";
import { BUSINESS } from "@/lib/constants";
import { cn } from "@/lib/format";

/** מסנן SVG שמדליל את כתב היד של זלדי (כתב היד תמיד דק) */
export function ThinHandFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <filter id="zeldi-thin" x="-5%" y="-5%" width="110%" height="110%">
        <feMorphology operator="erode" radius="0.55" />
      </filter>
    </svg>
  );
}

export function Logo({ className, size = 56 }: { className?: string; size?: number }) {
  return (
    <Image
      src="/brand/zeldi-logo-t.png"
      alt="זלדי – ככה עושים שמח"
      width={size}
      height={Math.round(size * 0.95)}
      className={className}
      priority
    />
  );
}

/** פס יצירת הקשר של זלדי (סגול-פטל) */
export function ContactBar({ className }: { className?: string }) {
  return (
    <div className={cn("bg-zeldi-mauve text-white text-[12px] font-bold px-4 py-2 text-center", className)}>
      <span dir="ltr">{BUSINESS.site} | {BUSINESS.email} | {BUSINESS.phone}</span>
      <span className="font-light opacity-80"> | ביטוח מקיף | באישור גפן</span>
    </div>
  );
}

/** עיגולי בוקה רכים לרקע הגרדיאנט */
export function Bokeh() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <span className="absolute -top-6 left-6 h-24 w-24 rounded-full bg-zeldi-orange/50 blur-2xl" />
      <span className="absolute top-10 left-1/3 h-3 w-3 rounded-full bg-white/50" />
      <span className="absolute top-4 right-1/4 h-2 w-2 rounded-full bg-zeldi-gold/80" />
      <span className="absolute bottom-6 left-10 h-4 w-4 rounded-full bg-zeldi-star/60" />
      <span className="absolute -bottom-10 right-10 h-32 w-32 rounded-full bg-zeldi-pink/40 blur-3xl" />
      <svg className="absolute bottom-3 left-4 h-6 w-6 text-zeldi-star/80" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2l2.6 6.3L21 9l-5 4.4L17.5 20 12 16.6 6.5 20 8 13.4 3 9l6.4-.7z" />
      </svg>
    </div>
  );
}
