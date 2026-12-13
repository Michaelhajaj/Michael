"use client";
import { useState } from "react";

export default function ContactForm() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(null); setState("busy");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(f)) }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok) setState("done"); else { setError(d?.message ?? "השליחה נכשלה. נסו שוב."); setState("idle"); }
  }
  if (state === "done") return <div className="card text-center" role="status"><h2 className="text-2xl font-bold">ההודעה נשלחה ✓</h2><p className="mt-2">תודה! נחזור אליכם בהקדם.</p></div>;
  return (
    <form onSubmit={submit} className="card space-y-5">
      <div><label htmlFor="c-name" className="label">שם (לא חובה)</label><input id="c-name" name="name" maxLength={80} className="input" autoComplete="name" /></div>
      <div><label htmlFor="c-email" className="label">דוא״ל *</label><input id="c-email" name="email" type="email" required maxLength={200} className="input" dir="ltr" autoComplete="email" /></div>
      <div><label htmlFor="c-msg" className="label">הודעה *</label><textarea id="c-msg" name="message" required minLength={5} maxLength={2000} rows={6} className="input" /></div>
      <div aria-hidden className="absolute -start-[9999px]"><label>אל תמלאו<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div aria-live="assertive">{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}</div>
      <button className="btn btn-navy w-full" disabled={state === "busy"}>{state === "busy" ? "שולחים…" : "שליחה"}</button>
    </form>
  );
}
