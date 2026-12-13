import ContactForm from "@/components/ContactForm";
export const metadata = { title: "יצירת קשר" };
export default function Contact() {
  return (
    <div className="section max-w-xl">
      <h1 className="mb-2 text-4xl font-black">יצירת קשר</h1>
      <p className="mb-8 text-navy-600">שאלה, תיקון או בעיה בתשלום? כתבו לנו. הטופס מאובטח ופרטיכם לא יפורסמו.</p>
      <ContactForm />
    </div>
  );
}
