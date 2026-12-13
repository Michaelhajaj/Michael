import { query, one } from "./db";

/** Fee estimate (only used when the provider has not reported the real fee). Configure via env. */
export function estimateFee(amountAgorot: number): number {
  const pct = Number(process.env.FEE_ESTIMATE_PERCENT ?? 0);
  const fixed = Number(process.env.FEE_ESTIMATE_FIXED_AGOROT ?? 0);
  return Math.round((amountAgorot * pct) / 100 + fixed);
}
export const feeEstimateConfigured = () => !!process.env.FEE_ESTIMATE_PERCENT || !!process.env.FEE_ESTIMATE_FIXED_AGOROT;

export type AdminStats = {
  gross: number; refunded: number; feeKnown: number; feeEstimated: number; estimatedCount: number; net: number;
  count: number; donors: number; failed: number; pending: number;
};

export async function getAdminStats(): Promise<AdminStats> {
  const rows = await query<{ amount_agorot: number; refunded_agorot: number; fee_agorot: number | null; donor_email: string | null }>(
    "select amount_agorot, refunded_agorot, fee_agorot, donor_email from donations where status in ('paid','partially_refunded','refunded')",
  );
  let gross = 0, refunded = 0, feeKnown = 0, feeEstimated = 0, estimatedCount = 0;
  const emails = new Set<string>();
  for (const r of rows) {
    gross += r.amount_agorot; refunded += r.refunded_agorot;
    if (r.donor_email) emails.add(r.donor_email.toLowerCase());
    if (r.refunded_agorot >= r.amount_agorot) continue; // fully refunded: fee treatment is provider-specific, ignored in net
    if (r.fee_agorot != null) feeKnown += r.fee_agorot;
    else { feeEstimated += estimateFee(r.amount_agorot); estimatedCount++; }
  }
  const c = await one<{ failed: number; pending: number }>("select count(*) filter (where status in ('failed','cancelled'))::int failed, count(*) filter (where status='pending')::int pending from donations");
  const count = rows.filter((r) => r.refunded_agorot < r.amount_agorot).length;
  return { gross, refunded, feeKnown, feeEstimated, estimatedCount, net: gross - refunded - feeKnown - feeEstimated, count, donors: emails.size, failed: c?.failed ?? 0, pending: c?.pending ?? 0 };
}

export async function getDailyTotals(days = 30) {
  return query<{ day: string; total: number; n: number }>(
    `select to_char(d::date, 'YYYY-MM-DD') as day, coalesce(sum(x.amount_agorot - x.refunded_agorot), 0) as total, count(x.id)::int as n
     from generate_series(current_date - ($1::int - 1), current_date, '1 day') d
     left join donations x on x.paid_at::date = d::date and x.status in ('paid','partially_refunded')
     group by d order by d`,
    [days],
  );
}
