"use client";
import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next ?? "/"} />
      <input name="password" type="password" required autoFocus placeholder="סיסמה" className="input text-center" />
      {state?.error && <p className="text-center text-sm font-semibold text-rose-600">{state.error}</p>}
      <button className="btn-primary h-12 w-full" disabled={pending}>{pending ? "נכנסת…" : "כניסה"}</button>
    </form>
  );
}
