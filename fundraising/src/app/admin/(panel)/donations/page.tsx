import Link from "next/link";
import { InlineAction } from "@/components/AdminForms";
import { refundDonation } from "../../actions";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatILS } from "@/lib/money";
import { can } from "@/lib/permissions";
import { estimateFee } from "@/lib/stats";

const FILTERS: Record<string, [string, string]> = {
  all: ["הכול", "true"],
  paid: ["שולמו", "status in ('paid','partially_refunded')"],
  failed: ["נכשלו", "status in ('failed','cancelled')"],
  pending: ["ממתינות", "status = 'pending'"],
  refunded: ["הוחזרו", "status in ('refunded','partially_refunded')"],
};
const STATUS: Record<string, string> = { pending: "ממתין", paid: "שולם", failed: "נכשל", cancelled: "בוטל", refunded: "הוחזר", partially_refunded: "הוחזר חלקית" };

export default async function Donations({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const a = await requireAdmin("view");
  const { f = "all" } = await searchParams;
  const where = (FILTERS[f] ?? FILTERS.all)[1]; // value comes from a fixed allow-list, never from user input
  const rows = await query<any>(`select id, status, amount_agorot, fee_agorot, refunded_agorot, public_ref, provider, donor_name, donor_email, failure_reason, is_demo, created_at, paid_at from donations where ${where} order by created_at desc limit 300`);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black">תרומות</h1>
      <p className="text-sm text-navy-600">סכומי תרומות מאומתות אינם ניתנים לעריכה. תיקון אפשרי רק באמצעות החזר דרך ספק הסליקה.</p>
      <nav className="flex flex-wrap gap-2" aria-label="סינון">{Object.entries(FILTERS).map(([k, [t]]) => <Link key={k} href={`/admin/donations?f=${k}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${f === k ? "bg-navy-800 text-white" : "bg-white"}`}>{t}</Link>)}</nav>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-soft">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="bg-navy-50 text-navy-600"><tr>{["תאריך", "סטטוס", "סכום", "עמלה", "תורם", "אסמכתא", ""].map((h) => <th key={h} className="p-3 text-start">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => {
              const refundable = ["paid", "partially_refunded"].includes(r.status);
              return (
                <tr key={r.id} className="border-t align-top">
                  <td className="p-3 whitespace-nowrap">{r.created_at.toLocaleString("he-IL")}</td>
                  <td className="p-3">{STATUS[r.status]}{r.is_demo && <span className="ms-1 rounded bg-red-100 px-1 text-xs text-red-800">DEMO</span>}{r.failure_reason && <div className="text-xs text-red-700" dir="ltr">{r.failure_reason}</div>}</td>
                  <td className="p-3 font-bold">{formatILS(r.amount_agorot)}{r.refunded_agorot > 0 && <div className="text-xs font-normal text-navy-500">הוחזר {formatILS(r.refunded_agorot)}</div>}</td>
                  <td className="p-3">{refundable ? (r.fee_agorot != null ? formatILS(r.fee_agorot) : <span title="הערכה">~{formatILS(estimateFee(r.amount_agorot))}</span>) : "—"}</td>
                  <td className="p-3">{r.donor_name || "—"}<div className="text-xs text-navy-500" dir="ltr">{r.donor_email}</div></td>
                  <td className="p-3 font-mono text-xs" dir="ltr">{r.public_ref.slice(0, 8)}</td>
                  <td className="p-3">{refundable && can(a.role, "refund") && (
                    <InlineAction action={refundDonation} label="החזר" danger>
                      <input type="hidden" name="id" value={r.id} />
                      <input name="amount" type="number" step="0.01" min="0.01" max={(r.amount_agorot - r.refunded_agorot) / 100} defaultValue={(r.amount_agorot - r.refunded_agorot) / 100} className="input !w-24 !py-1" aria-label="סכום להחזר ב-₪" />
                    </InlineAction>)}</td>
                </tr>);
            })}
            {!rows.length && <tr><td colSpan={7} className="p-6 text-center text-navy-500">אין תרומות להצגה</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
