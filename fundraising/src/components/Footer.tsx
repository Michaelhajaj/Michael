import Link from "next/link";
import { SITE_NAME } from "@/lib/config";

export default function Footer() {
  return (
    <footer className="mt-10 bg-navy-900 text-navy-100">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-3">
        <div>
          <p className="font-serif text-xl font-black text-white">{SITE_NAME}</p>
          <p className="mt-3 text-sm leading-7 text-navy-200">גיוס המונים למשפחה צעירה בישראל. זהות המשפחה נשמרת באנונימיות; הזיהוי המלא נמסר רק לספק הסליקה ולגורמים שהחוק מחייב.</p>
        </div>
        <nav aria-label="תחתית" className="grid grid-cols-2 gap-2 text-sm">
          {[["/story", "הסיפור"], ["/donate", "תרומה"], ["/transparency", "שקיפות"], ["/faq", "שאלות ותשובות"], ["/contact", "יצירת קשר"], ["/terms", "תנאי שימוש"], ["/privacy", "מדיניות פרטיות"]].map(([h, t]) => (
            <Link key={h} href={h} className="hover:text-gold-300">{t}</Link>
          ))}
        </nav>
        <p className="text-sm leading-7 text-navy-200">פרטי כרטיס האשראי מוזנים אך ורק בדף התשלום המאובטח של ספק הסליקה ואינם עוברים או נשמרים בשרתי האתר.</p>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs text-navy-300">© {new Date().getFullYear()} {SITE_NAME}</p>
    </footer>
  );
}
