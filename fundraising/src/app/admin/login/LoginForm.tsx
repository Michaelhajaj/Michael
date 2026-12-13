"use client";
import { useActionState } from "react";
import { loginAction } from "../actions";

export default function LoginForm() {
  const [state, run, pending] = useActionState(loginAction, undefined);
  return (
    <form action={run} className="space-y-4">
      <div><label htmlFor="email" className="label">דוא״ל</label><input id="email" name="email" type="email" required defaultValue={state?.email ?? ""} autoComplete="username" className="input" dir="ltr" /></div>
      <div><label htmlFor="password" className="label">סיסמה</label><input id="password" name="password" type="password" required autoComplete="current-password" className="input" dir="ltr" /></div>
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      <button disabled={pending} className="btn btn-navy w-full">{pending ? "מתחברים…" : "התחברות"}</button>
    </form>
  );
}
