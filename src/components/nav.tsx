"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, Users, Wallet, Plus, MessageCircleHeart, Settings } from "lucide-react";
import { cn } from "@/lib/format";
import { Logo, ContactBar } from "./brand";

const items = [
  { href: "/", label: "בית", icon: Home },
  { href: "/calendar", label: "יומן", icon: CalendarDays },
  { href: "/customers", label: "לקוחות", icon: Users },
  { href: "/collections", label: "גבייה", icon: Wallet },
];
const extra = [
  { href: "/automations", label: "הודעות ואוטומציות", icon: MessageCircleHeart },
  { href: "/settings", label: "הגדרות ומפעילות", icon: Settings },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

export function BottomNav() {
  const path = usePathname();
  const [a, b, c, d] = items;
  const Item = ({ it }: { it: (typeof items)[number] }) => (
    <Link
      href={it.href}
      className={cn(
        "flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold",
        isActive(path, it.href) ? "text-zeldi-purple" : "text-zeldi-purple/45"
      )}
    >
      <it.icon className="h-6 w-6" strokeWidth={isActive(path, it.href) ? 2.4 : 1.8} />
      {it.label}
    </Link>
  );
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-zeldi-line bg-white/95 backdrop-blur lg:hidden pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-lg items-end">
        <Item it={a} />
        <Item it={b} />
        <Link href="/events/new" aria-label="אירוע חדש" className="-mt-6 flex flex-1 justify-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-hero text-white shadow-lg shadow-zeldi-pink/30 ring-4 ring-white">
            <Plus className="h-7 w-7" strokeWidth={2.6} />
          </span>
        </Link>
        <Item it={c} />
        <Item it={d} />
      </div>
    </nav>
  );
}

export function SideNav() {
  const path = usePathname();
  return (
    <aside className="hidden lg:flex fixed inset-y-0 right-0 w-64 flex-col border-l border-zeldi-line bg-white">
      <div className="flex flex-col items-center px-6 pt-8 pb-6">
        <Logo size={110} />
      </div>
      <Link href="/events/new" className="btn-primary mx-5 mb-4 bg-hero">
        <Plus className="h-5 w-5" /> אירוע חדש
      </Link>
      <nav className="flex-1 space-y-1 px-3">
        {[...items, ...extra].map((it) => (
          <Link
            key={it.href}
            href={it.href}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-4 py-2.5 font-semibold",
              isActive(path, it.href) ? "bg-zeldi-mist text-zeldi-purple" : "text-zeldi-purple/60 hover:bg-zeldi-mist/60"
            )}
          >
            <it.icon className="h-5 w-5" /> {it.label}
          </Link>
        ))}
      </nav>
      <ContactBar className="text-[10px] leading-relaxed" />
    </aside>
  );
}

/** כותרת עליונה במובייל */
export function TopBar({ title, back, action }: { title?: string; back?: string; action?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-zeldi-line/70 bg-white/90 backdrop-blur lg:bg-transparent lg:border-0 lg:backdrop-blur-0 lg:static">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 lg:h-16 lg:px-8">
        {back ? (
          <Link href={back} className="-mr-2 grid h-10 w-10 place-items-center rounded-full text-zeldi-purple hover:bg-zeldi-mist" aria-label="חזרה">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M9 6l6 6-6 6" /></svg>
          </Link>
        ) : (
          <Link href="/" className="lg:hidden"><Logo size={36} /></Link>
        )}
        <h1 className="h-title flex-1 truncate text-xl lg:text-2xl">{title}</h1>
        {action}
        {!back && (
          <div className="flex items-center lg:hidden">
            {extra.map((it) => (
              <Link key={it.href} href={it.href} aria-label={it.label} className="grid h-10 w-10 place-items-center rounded-full text-zeldi-purple/70 hover:bg-zeldi-mist">
                <it.icon className="h-5 w-5" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
