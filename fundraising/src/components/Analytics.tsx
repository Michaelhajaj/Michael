"use client";
import { useEffect, useState } from "react";
import Script from "next/script";

const GA = process.env.NEXT_PUBLIC_GA_ID;
const KEY = "analytics-consent";

/** Google Analytics loads ONLY after explicit consent, with IP anonymisation and no ad signals. */
export default function Analytics() {
  const [consent, setConsent] = useState<string | null>("unknown");
  useEffect(() => setConsent(localStorage.getItem(KEY)), []);
  if (!GA) return null;
  const choose = (v: "yes" | "no") => { localStorage.setItem(KEY, v); setConsent(v); };
  return (
    <>
      {consent === "yes" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}',{anonymize_ip:true,allow_google_signals:false,allow_ad_personalization_signals:false});`}</Script>
        </>
      )}
      {consent === null && (
        <div role="dialog" aria-label="הסכמה לסטטיסטיקה" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-2xl border border-navy-100 bg-white p-4 shadow-soft">
          <p className="text-sm leading-6">אנו משתמשים ב-Google Analytics באופן אנונימי לצורך שיפור האתר, רק באישורך. פרטים במדיניות הפרטיות.</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => choose("yes")} className="btn btn-navy !min-h-[40px] !py-1.5 text-sm">מסכים/ה</button>
            <button onClick={() => choose("no")} className="btn btn-ghost !min-h-[40px] !py-1.5 text-sm">לא תודה</button>
          </div>
        </div>
      )}
    </>
  );
}
