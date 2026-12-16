"use client";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/format";

export function Submit({ children, className, pendingText = "שומרת…" }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={cn("btn-primary", className)}>{pending ? pendingText : children}</button>;
}

export function ConfirmButton({ action, children, message, className }: { action: () => Promise<void>; children: React.ReactNode; message: string; className?: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      <button type="submit" className={className}>{children}</button>
    </form>
  );
}
