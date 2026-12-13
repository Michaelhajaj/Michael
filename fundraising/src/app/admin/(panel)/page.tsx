import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { feeEstimateConfigured, getAdminStats, getDailyTotals } from "@/lib/stats";
import { formatILS } from "@/lib/money";
import { getCampaign } from "@/lib/campaign";

const Stat = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="card !p-5"><p className="text-sm font-semibold text-navy-500">{label}</p><p className="mt-1 font-serif text-3xl font-black text-navy-800">{value}</p>{sub && <p className="mt-1 text-xs text-navy-500">{sub}</p>}</div>
);

export default async function Dashboard() {
  const a = await requireAdmin("view");
  const [s, daily, c] = await Promise.all([getAdminStats(), getDailyTotals(30), getCampaign()]);
  const max = Math.max(1, ...daily.map((d) => d.total));
  const fees = s.feeKnown + s.feeEstimated;
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-black">סקירה</h1>
      {!c.donations_enabled && <p className="rounded-xl bg-amber-50 p-4 text-amber-900">התרומות סגורות לציבור כרגע. ניתן לפתוח בעמוד "קמפיין".</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="סך תרומות (ברוטו)" value={formatILS(s.gross)} sub={s.refunded ? `הוחזרו ${formatILS(s.refunded)}` : undefined} />
        <Stat label="עמלות סליקה" value={formatILS(fees)} sub={s.estimatedCount ? `מתוכן הערכה עבור ${s.estimatedCount} תרומות (ספק טרם דיווח)` : "לפי דיווח הספק"} />
        <Stat label="נטו אחרי עמלות" value={formatILS(s.net)} sub={`יעד נטו: ${formatILS(c.goal_net_agorot)}`} />
        <Stat label="תורמים (דוא״ל ייחודי)" value={String(s.donors)} sub={`תרומות מאומתות: ${s.count} · נכשלו: ${s.failed} · ממתינות: ${s.pending}`} />
      </div>
      {!feeEstimateConfigured() && s.estimatedCount > 0 && <p className="text-sm text-navy-600">לא הוגדרה הערכת עמלה (FEE_ESTIMATE_PERCENT), לכן תרומות ללא נתון עמלה מהספק נספרות ללא עמלה.</p>}
      <section className="card">
        <h2 className="mb-4 text-xl font-bold">תרומות לפי יום (30 ימים אחרונים)</h2>
        <div className="flex h-40 items-end gap-1" role="img" aria-label="תרומות יומיות">
          {daily.map((d) => <div key={d.day} title={`${d.day}: ${formatILS(d.total)} (${d.n})`} className="flex-1 rounded-t bg-gold-500" style={{ height: `${Math.max(2, (d.total / max) * 100)}%`, opacity: d.total ? 1 : 0.25 }} />)}
        </div>
        <div className="mt-2 flex justify-between text-xs text-navy-500"><span>{daily[0]?.day}</span><span>{daily.at(-1)?.day}</span></div>
        <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold">טבלה</summary>
          <table className="mt-2 w-full text-sm"><thead><tr className="text-start text-navy-500"><th className="text-start">תאריך</th><th className="text-start">תרומות</th><th className="text-start">סכום</th></tr></thead>
            <tbody>{[...daily].reverse().filter((d) => d.n).map((d) => <tr key={d.day} className="border-t"><td>{d.day}</td><td>{d.n}</td><td>{formatILS(d.total)}</td></tr>)}</tbody></table></details>
      </section>
      {can(a.role, "export") && <a href="/api/admin/export" className="btn btn-gold">ייצוא דוח CSV</a>}
    </div>
  );
}
