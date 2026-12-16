"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** חלון תחתון (bottom sheet) במובייל / מודאל בדסקטופ */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 mt-auto w-full max-w-none rounded-t-3xl bg-white p-0 backdrop:bg-zeldi-deep/40 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      <div className="max-h-[85dvh] overflow-y-auto p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-zeldi-line sm:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <h3 className="h-title text-lg">{title}</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-zeldi-mist" aria-label="סגירה"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
