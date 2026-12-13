"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { MAX_DONATION_SHEKELS, MIN_DONATION_SHEKELS, PRESET_AMOUNTS } from "@/lib/config";
import { formatShekels } from "@/lib/money";

export default function DonateForm({ initialAmount, enabled }: { initialAmount?: number; enabled: boolean }) {
  const isPreset = (n?: number) => !!n && (PRESET_AMOUNTS as readonly number[]).includes(n);
  const [preset, setPreset] = useState<number | "other">(isPreset(initialAmount) ? initialAmount! : initialAmount ? "other" : 180);
  const [custom, setCustom] = useState(initialAmount && !isPreset(initialAmount) ? String(initialAmount) : "");
  const [showName, setShowName] = useState(false);
  const [showMessage, setShowMessage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // One key per page load: re-submitting (double-click, retry) can never create a second charge.
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

  const amount = preset === "other" ? Number(custom) : preset;
  const valid = Number.isInteger(amount) && amount >= MIN_DONATION_SHEKELS && amount <= MAX_DONATION_SHEKELS;

  if (!enabled) return <div className="card text-center"><h2 className="text-2xl font-bold">התרומות ייפתחו בקרוב</h2><p className="mt-3 text-navy-700">אנחנו משלימים את אישורי הסליקה. תודה על הסבלנות!</p><Link href="/" className="btn btn-ghost mt-6">חזרה לעמוד הבית</Link></div>;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (!valid) { setError(`אנא בחרו סכום בין ${formatShekels(MIN_DONATION_SHEKELS)} ל-${formatShekels(MAX_DONATION_SHEKELS)} (מספר שלם).`); return; }
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const res = await fetch("/api/donations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountShekels: amount, idempotencyKey, name: String(f.get("name") ?? ""), showName,
          email: String(f.get("email") ?? ""), message: String(f.get("message") ?? ""), showMessage,
          acceptTerms: f.get("terms") === "on", website: String(f.get("website") ?? ""),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.redirectUrl) { window.location.assign(data.redirectUrl); return; }
      setError(data.message ?? "אירעה שגיאה. לא בוצע חיוב. אנא נסו שוב.");
    } catch { setError("בעיית תקשורת. לא בוצע חיוב. בדקו את החיבור ונסו שוב."); }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="card space-y-8" noValidate>
      <fieldset>
        <legend className="mb-3 text-xl font-bold">בחרו סכום תרומה (תרומה חד-פעמית)</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PRESET_AMOUNTS.map((a) => (
            <label key={a} className={`flex min-h-[56px] cursor-pointer items-center justify-center rounded-2xl border-2 font-serif text-xl font-bold transition focus-within:outline focus-within:outline-[3px] focus-within:outline-gold-500 ${preset === a ? "border-gold-500 bg-cream-100 text-navy-900" : "border-navy-100 bg-white text-navy-700 hover:border-gold-400"}`}>
              <input type="radio" name="amount" className="sr-only" checked={preset === a} onChange={() => setPreset(a)} />{formatShekels(a)}
            </label>
          ))}
          <label className={`flex min-h-[56px] cursor-pointer items-center justify-center rounded-2xl border-2 text-lg font-bold transition focus-within:outline focus-within:outline-[3px] focus-within:outline-gold-500 ${preset === "other" ? "border-gold-500 bg-cream-100" : "border-dashed border-navy-200 bg-white hover:border-gold-400"}`}>
            <input type="radio" name="amount" className="sr-only" checked={preset === "other"} onChange={() => setPreset("other")} />סכום אחר
          </label>
        </div>
        {preset === "other" && (
          <div className="mt-4 max-w-xs">
            <label htmlFor="custom" className="label">סכום ב-₪</label>
            <input id="custom" inputMode="numeric" pattern="[0-9]*" className="input" value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder={`${MIN_DONATION_SHEKELS}–${MAX_DONATION_SHEKELS}`} autoFocus />
          </div>
        )}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="name" className="label">שם (לא חובה)</label><input id="name" name="name" maxLength={60} autoComplete="name" className="input" /></div>
        <div><label htmlFor="email" className="label">דוא״ל לשליחת אישור *</label><input id="email" name="email" type="email" required maxLength={200} autoComplete="email" className="input" dir="ltr" /></div>
      </div>
      <label className="flex items-start gap-3"><input type="checkbox" className="mt-1.5 h-5 w-5 accent-gold-600" checked={showName} onChange={(e) => setShowName(e.target.checked)} /><span>להציג את שמי ברשימת התורמים באתר <span className="block text-sm text-navy-500">אם לא תסמנו — התרומה תוצג כ"תורם/ת אנונימי/ת".</span></span></label>

      <div>
        <label htmlFor="message" className="label">הודעה אישית (לא חובה)</label>
        <textarea id="message" name="message" rows={3} maxLength={500} className="input" placeholder="מילים טובות למשפחה…" />
        <label className="mt-3 flex items-start gap-3"><input type="checkbox" className="mt-1.5 h-5 w-5 accent-gold-600" checked={showMessage} onChange={(e) => setShowMessage(e.target.checked)} /><span>אשמח שההודעה תוצג באתר <span className="block text-sm text-navy-500">ההודעה תפורסם רק לאחר אישור ידני. אחרת — היא תישאר פרטית ותגיע למשפחה בלבד.</span></span></label>
      </div>

      {/* honeypot — hidden from people and assistive tech */}
      <div aria-hidden className="absolute -start-[9999px]"><label>אל תמלאו<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

      <label className="flex items-start gap-3"><input name="terms" type="checkbox" required className="mt-1.5 h-5 w-5 accent-gold-600" /><span>קראתי ואני מסכים/ה ל<Link href="/terms" className="underline">תנאי השימוש</Link> ול<Link href="/privacy" className="underline">מדיניות הפרטיות</Link>.</span></label>

      <div aria-live="assertive">{error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">{error}</p>}</div>

      <button type="submit" disabled={busy} className="btn btn-gold w-full !min-h-[56px] text-lg disabled:opacity-60">{busy ? "מעבירים לדף תשלום מאובטח…" : valid ? `המשך לתשלום מאובטח · ${formatShekels(amount)}` : "המשך לתשלום מאובטח"}</button>
      <p className="text-center text-sm text-navy-500">🔒 פרטי האשראי מוזנים רק בדף התשלום של ספק הסליקה. הם לא עוברים דרך האתר ולא נשמרים אצלנו.</p>
    </form>
  );
}
