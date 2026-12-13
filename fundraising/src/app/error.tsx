"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="section text-center"><h1 className="text-3xl font-black">משהו השתבש</h1><p className="mt-3">אנא נסו שוב. אם בוצע חיוב, אל תשלמו שוב — פנו אלינו בטופס יצירת הקשר.</p><button onClick={reset} className="btn btn-navy mt-6">ניסיון חוזר</button></div>;
}
