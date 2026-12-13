import Link from "next/link";
import { PRESET_AMOUNTS } from "@/lib/config";
import { formatShekels } from "@/lib/money";

export default function AmountGrid() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="סכומי תרומה">
      {PRESET_AMOUNTS.map((a) => (
        <li key={a}><Link href={`/donate?amount=${a}`} className="flex min-h-[64px] items-center justify-center rounded-2xl border border-navy-200 bg-white font-serif text-2xl font-bold text-navy-800 transition hover:-translate-y-0.5 hover:border-gold-500 hover:shadow-soft">{formatShekels(a)}</Link></li>
      ))}
      <li><Link href="/donate" className="flex min-h-[64px] items-center justify-center rounded-2xl border border-dashed border-gold-500 bg-cream-100 text-lg font-bold text-navy-800 transition hover:-translate-y-0.5 hover:shadow-soft">סכום אחר</Link></li>
    </ul>
  );
}
