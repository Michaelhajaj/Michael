import Link from "next/link";
import { Todo } from "@/components/DraftNotice";
export const metadata = { title: "שאלות ותשובות" };

const faqs: [string, React.ReactNode][] = [
  ["למה המשפחה אנונימית?", "המשפחה בחרה לשמור על פרטיותה. אנחנו לא מפרסמים שם משפחה, כתובת, טלפון או תמונות ילדים. הזיהוי המלא והאמיתי נמסר לספק הסליקה ולגורמים שהחוק מחייב."],
  ["איך אפשר לדעת שהגיוס אמיתי?", <>המערכת מציגה רק תרומות שאושרו בפועל על ידי ספק הסליקה. כל הכללים מפורטים ב<Link className="underline" href="/transparency">עמוד השקיפות</Link>.</>],
  ["האם התשלום מאובטח?", "כן. פרטי הכרטיס מוזנים בדף התשלום של ספק הסליקה בלבד ולא עוברים או נשמרים בשרתי האתר."],
  ["האם אפשר לתרום בעילום שם?", "בהחלט. כברירת מחדל שמך לא מוצג. אפשר גם לבחור שההודעה האישית תישאר פרטית."],
  ["האם אקבל קבלה או אישור לצורכי מס?", <>אישור קבלת תשלום יישלח לדוא״ל. התרומה <b>אינה מזכה בהטבת מס</b> ואין בה אישור לפי סעיף 46 לפקודת מס הכנסה. <Todo>אם יתקבל מסמך חשבונאי/קבלה מהספק — לעדכן כאן</Todo></>],
  ["חויבתי אבל לא קיבלתי אישור, מה עושים?", <>המתינו מספר דקות — האישור נשלח אוטומטית. אם לא הגיע, פנו אלינו דרך <Link className="underline" href="/contact">טופס יצירת הקשר</Link> עם הסכום והתאריך (לעולם אל תשלחו פרטי כרטיס).</>],
  ["האם אפשר לקבל החזר?", <><Todo>מדיניות ההחזרים — להשלמה לאחר ייעוץ משפטי</Todo> ניתן לפנות אלינו בבקשה בטופס יצירת הקשר.</>],
  ["מה קורה אם לא מגיעים ליעד, או אם מגייסים יותר?", <>ראו הסבר מלא בעמוד <Link className="underline" href="/transparency">השקיפות</Link>.</>],
  ["אפשר לתרום מחוץ לישראל?", "כן, אם כרטיס האשראי שלכם מאפשר חיוב בשקלים. התמיכה במטבעות נוספים נבחנת."],
];

export default function FAQ() {
  return (
    <div className="section max-w-3xl">
      <h1 className="mb-8 text-4xl font-black">שאלות ותשובות</h1>
      <div className="space-y-3">
        {faqs.map(([q, a]) => (
          <details key={q} className="group rounded-2xl border border-navy-100 bg-white p-5 open:shadow-soft">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold">{q}<span aria-hidden className="text-gold-600 transition group-open:rotate-45">＋</span></summary>
            <div className="mt-3 text-lg leading-8 text-navy-700">{a}</div>
          </details>
        ))}
      </div>
    </div>
  );
}
