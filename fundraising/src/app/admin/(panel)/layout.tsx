import Link from "next/link";
import { logoutAction } from "../actions";
import { requireAdmin } from "@/lib/auth";
import { can, ROLE_LABELS } from "@/lib/permissions";
import { getProvider } from "@/lib/payments";

export const dynamic = "force-dynamic";
export const metadata = { title: "ניהול", robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const a = await requireAdmin("view");
  let provider = "לא מוגדר";
  try { const p = getProvider(); provider = p.isLive ? p.name : `${p.name} (סימולציה)`; } catch {}
  const nav = [["/admin", "סקירה"], ["/admin/donations", "תרומות"], ["/admin/messages", "הודעות"], ["/admin/campaign", "קמפיין"], ...(can(a.role, "manage_users") ? [["/admin/users", "משתמשים"]] : [])];
  return (
    <div className="min-h-screen bg-navy-50">
      <header className="bg-navy-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <nav aria-label="ניהול" className="flex flex-wrap gap-4 font-semibold">{nav.map(([h, t]) => <Link key={h} href={h} className="hover:text-gold-300">{t}</Link>)}</nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="rounded bg-white/10 px-2 py-1">סליקה: {provider}</span>
            <span dir="ltr">{a.email}</span><span>({ROLE_LABELS[a.role]})</span>
            <form action={logoutAction}><button className="underline">יציאה</button></form>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-8">{children}</div>
    </div>
  );
}
