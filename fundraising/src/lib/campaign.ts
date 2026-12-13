import { demoFilter, one, query } from "./db";

export type Campaign = {
  goal_net_agorot: number; headline: string; subheadline: string; story: string;
  story_is_placeholder: boolean; donations_enabled: boolean;
};

export async function getCampaign(): Promise<Campaign> {
  const c = await one<Campaign>("select goal_net_agorot, headline, subheadline, story, story_is_placeholder, donations_enabled from campaign where id = 1");
  if (!c) throw new Error("campaign row missing — run npm run db:migrate");
  return c;
}

export type PublicStats = { goalAgorot: number; raisedAgorot: number; donationsCount: number };

/** Public numbers come ONLY from verified (paid) donations, net of refunds. */
export async function getPublicStats(): Promise<PublicStats> {
  const [c, s] = await Promise.all([
    getCampaign(),
    one<{ n: number; raised: number }>(
      `select count(*)::int as n, coalesce(sum(amount_agorot - refunded_agorot), 0) as raised
       from donations where status in ('paid','partially_refunded') ${demoFilter}`,
    ),
  ]);
  return { goalAgorot: c.goal_net_agorot, raisedAgorot: Number(s?.raised ?? 0), donationsCount: s?.n ?? 0 };
}

export type PublicMessage = { who: string; text: string; at: string };

/** Only paid + donor-opted-in + admin-approved messages. Name only if donor chose to show it. */
export async function getPublicMessages(limit = 12): Promise<PublicMessage[]> {
  const rows = await query<{ donor_name: string | null; show_name: boolean; message: string; paid_at: Date }>(
    `select donor_name, show_name, message, paid_at from donations
     where status in ('paid','partially_refunded') and show_message and message_status = 'approved' and message <> '' ${demoFilter}
     order by paid_at desc limit $1`,
    [limit],
  );
  return rows.map((r) => ({
    who: r.show_name && r.donor_name ? r.donor_name : "תורם/ת אנונימי/ת",
    text: r.message,
    at: r.paid_at.toISOString(),
  }));
}
