import Link from "next/link";
import { SITE_NAME } from "@/lib/config";

const links = [["/story", "הסיפור"], ["/transparency", "שקיפות"], ["/faq", "שאלות ותשובות"], ["/contact", "יצירת קשר"]];

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-navy-100/70 bg-cream-50/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="flex items-center gap-2 font-serif text-xl font-black text-navy-800">
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-navy-800 text-gold-400">⌂</span>
          {SITE_NAME}
        </Link>
        <nav aria-label="ראשי" className="hidden items-center gap-6 md:flex">
          {links.map(([h, t]) => <Link key={h} href={h} className="font-medium text-navy-700 hover:text-gold-600">{t}</Link>)}
        </nav>
        <Link href="/donate" className="btn btn-gold !min-h-[44px] !px-5 !py-2 text-sm">לתרומה</Link>
      </div>
      <nav aria-label="ראשי נייד" className="flex justify-center gap-5 overflow-x-auto border-t border-navy-100/60 px-4 py-2 text-sm md:hidden">
        {links.map(([h, t]) => <Link key={h} href={h} className="whitespace-nowrap font-medium text-navy-700">{t}</Link>)}
      </nav>
    </header>
  );
}
