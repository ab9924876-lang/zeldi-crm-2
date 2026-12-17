"use client";

// רשימת "הודעות לשליחה היום": לחיצה פותחת וואטסאפ עם ההודעה מוכנה, וההודעה מסומנת כנשלחה
import { useState, useTransition } from "react";
import { Send, X, ChevronDown } from "lucide-react";
import { markMessageSent, skipMessage } from "@/app/actions";
import { cn, waHref } from "@/lib/format";

export type ToSendItem = { id: string; name: string; trigger: string; phone: string; body: string };

export function ToSendList({ items }: { items: ToSendItem[] }) {
  const [, start] = useTransition();
  const [gone, setGone] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const list = items.filter((m) => !gone.includes(m.id));

  if (!list.length) {
    return <div className="card p-4 text-[15px] text-zeldi-purple/60">אין הודעות שמחכות לשליחה. כל הכבוד!</div>;
  }

  const done = (id: string, action: (id: string) => Promise<void>) => {
    setGone((g) => [...g, id]);
    start(() => action(id));
  };

  return (
    <div className="space-y-2">
      {list.map((m) => (
        <div key={m.id} className="card p-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setOpen(open === m.id ? null : m.id)} className="min-w-0 flex-1 text-right">
              <div className="truncate font-bold">{m.name}</div>
              <div className="flex items-center gap-1 text-sm text-zeldi-purple/60">
                {m.trigger}
                <ChevronDown className={cn("h-4 w-4 transition", open === m.id && "rotate-180")} />
              </div>
            </button>
            <button type="button" onClick={() => done(m.id, skipMessage)} aria-label="לא לשלוח"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-zeldi-purple/45 hover:bg-zeldi-mist">
              <X className="h-5 w-5" />
            </button>
            <a href={waHref(m.phone, m.body)} target="_blank" rel="noreferrer" onClick={() => done(m.id, markMessageSent)}
              className="btn-wa h-12 shrink-0 px-4">
              <Send className="h-4 w-4" />שליחה
            </a>
          </div>
          {open === m.id && <p className="mt-3 whitespace-pre-line rounded-2xl bg-[#E7FFDB] p-3 text-sm">{m.body}</p>}
        </div>
      ))}
    </div>
  );
}
