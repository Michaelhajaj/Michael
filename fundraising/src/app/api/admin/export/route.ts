import { audit } from "@/lib/audit";
import { toCsv } from "@/lib/csv";
import { query } from "@/lib/db";
import { currentAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { estimateFee } from "@/lib/stats";

export async function GET() {
  const a = await currentAdmin();
  if (!a) return new Response("unauthorized", { status: 401 });
  if (!can(a.role, "export")) return new Response("forbidden", { status: 403 });
  const rows = await query<any>(
    `select created_at, paid_at, status, amount_agorot, fee_agorot, refunded_agorot, public_ref, provider, donor_name, donor_email, show_name, show_message, message_status, failure_reason, is_demo
     from donations order by created_at desc`,
  );
  const sh = (n: number) => (n / 100).toFixed(2);
  const out: unknown[][] = [["נוצר", "שולם", "סטטוס", "סכום ₪", "עמלה ₪", "עמלה אמיתית?", "הוחזר ₪", "נטו ₪", "אסמכתא", "ספק", "שם", "דוא״ל", "שם מוצג", "הודעה מוצגת", "סטטוס הודעה", "סיבת כישלון", "דמו"]];
  for (const r of rows) {
    const real = r.fee_agorot != null;
    const fee = r.status === "paid" || r.status === "partially_refunded" ? (r.fee_agorot ?? estimateFee(r.amount_agorot)) : 0;
    out.push([r.created_at.toISOString(), r.paid_at?.toISOString() ?? "", r.status, sh(r.amount_agorot), sh(fee), real ? "כן" : "הערכה", sh(r.refunded_agorot), sh(Math.max(0, r.amount_agorot - r.refunded_agorot - fee)), r.public_ref, r.provider, r.donor_name ?? "", r.donor_email ?? "", r.show_name, r.show_message, r.message_status, r.failure_reason ?? "", r.is_demo]);
  }
  await audit(a.id, "export_csv", { rows: rows.length });
  return new Response(toCsv(out), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="donations-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
