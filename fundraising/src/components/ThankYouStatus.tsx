"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatILS } from "@/lib/money";

type S = { status: "pending" | "paid" | "failed" | "cancelled" | "refunded"; amountAgorot: number } | "notfound";

export default function ThankYouStatus({ reference, hintFailed }: { reference: string; hintFailed: boolean }) {
  const [s, setS] = useState<S | null>(null);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    let stop = false, tries = 0;
    const tick = async () => {
      try {
        const r = await fetch(`/api/donations/status?ref=${encodeURIComponent(reference)}`, { cache: "no-store" });
        if (r.status === 404) return setS("notfound");
        const d = await r.json();
        if (stop) return;
        setS(d);
        if (d.status === "pending" && ++tries < 30) setTimeout(tick, 2000); else if (d.status === "pending") setSlow(true);
      } catch { if (!stop && ++tries < 30) setTimeout(tick, 3000); }
    };
    tick();
    return () => { stop = true; };
  }, [reference]);

  const box = "card mx-auto max-w-xl text-center";
  if (s === "notfound") return <div className={box}><h1 className="text-3xl font-black">לא מצאנו את התרומה</h1><p className="mt-3">הקישור אינו תקין. אם בוצע חיוב, פנו אלינו בטופס יצירת הקשר.</p><Link className="btn btn-ghost mt-6" href="/contact">יצירת קשר</Link></div>;
  if (!s || (s.status === "pending" && !slow)) return <div className={box} aria-live="polite"><div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-4 border-navy-100 border-t-gold-500" /><h1 className="text-2xl font-black">מאמתים את התשלום…</h1><p className="mt-2 text-navy-600">זה אורך בדרך כלל כמה שניות. אין לסגור את הדף.</p></div>;
  if (s.status === "paid" || s.status === "refunded") return <div className={box}><div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-gold-400/20 text-3xl text-gold-600">✓</div><h1 className="text-3xl font-black sm:text-4xl">תודה רבה!</h1><p className="mt-3 text-lg text-navy-700">תרומתך בסך <b>{formatILS(s.amountAgorot)}</b> התקבלה ואושרה. אישור נשלח לדוא״ל שהזנת.</p><p className="mt-2 text-navy-700">אתם עכשיו חלק מהחלום. 💙</p><div className="mt-8 flex flex-wrap justify-center gap-3"><Link className="btn btn-gold" href="/">חזרה לעמוד הבית</Link></div></div>;
  if (s.status === "pending") return <div className={box}><h1 className="text-2xl font-black">התשלום עדיין בבדיקה</h1><p className="mt-3 text-navy-700">עדיין לא קיבלנו אישור מספק הסליקה. אם חויבתם, התרומה תתעדכן אוטומטית ותקבלו אישור במייל. אין צורך לשלם שוב.</p><Link className="btn btn-ghost mt-6" href="/contact">יצירת קשר</Link></div>;
  return <div className={box}><h1 className="text-2xl font-black">התשלום לא הושלם</h1><p className="mt-3 text-navy-700">{hintFailed || s.status === "failed" ? "התשלום נכשל או בוטל, ולא בוצע חיוב." : "התשלום בוטל."} אפשר לנסות שוב בכל עת.</p><Link className="btn btn-gold mt-6" href="/donate">ניסיון נוסף</Link></div>;
}
