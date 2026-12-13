import { SITE_URL, SITE_NAME } from "./config";
import { one, tx } from "./db";
import { sendDonationReceipt } from "./email";
import { log } from "./logger";
import { formatILS } from "./money";
import { getProvider } from "./payments";
import type { VerifiedEvent } from "./payments/types";
import type { DonationInput } from "./validation";
import { getCampaign } from "./campaign";

type Row = {
  id: string; public_ref: string; amount_agorot: number; status: string; checkout_url: string | null;
  donor_email: string | null; paid_at: Date | null; created_at: Date;
};

export type CreateResult =
  | { ok: true; redirectUrl: string }
  | { ok: false; code: "closed" | "in_progress" | "key_reuse" | "provider_error"; status: number };

/** Creates (or idempotently returns) a pending donation and a hosted checkout URL. No card data is handled here. */
export async function createDonation(input: DonationInput): Promise<CreateResult> {
  const campaign = await getCampaign();
  if (!campaign.donations_enabled) return { ok: false, code: "closed", status: 403 };
  const provider = getProvider();
  const amount = input.amountShekels * 100;

  const inserted = await one<Row>(
    `insert into donations (idempotency_key, amount_agorot, provider, donor_name, show_name, donor_email, message, show_message, is_demo)
     values ($1,$2,$3,$4,$5,$6,$7,$8,false)
     on conflict (idempotency_key) do nothing
     returning id, public_ref, amount_agorot, status, checkout_url, donor_email, paid_at, created_at`,
    [input.idempotencyKey, amount, provider.name, input.name || null, input.showName, input.email, input.message || null, input.showMessage && !!input.message],
  );

  if (!inserted) {
    // Same key submitted again (double click / retry): never create a second charge.
    const existing = await one<Row>("select id, public_ref, amount_agorot, status, checkout_url, donor_email, paid_at, created_at from donations where idempotency_key = $1", [input.idempotencyKey]);
    if (!existing || existing.amount_agorot !== amount || existing.donor_email !== input.email) return { ok: false, code: "key_reuse", status: 409 };
    if (existing.status === "paid") return { ok: true, redirectUrl: `${SITE_URL}/thank-you?ref=${existing.public_ref}` };
    if (existing.status === "pending" && existing.checkout_url) return { ok: true, redirectUrl: existing.checkout_url };
    return { ok: false, code: "in_progress", status: 409 };
  }

  try {
    const r = await provider.createCheckout({
      publicRef: inserted.public_ref,
      amountAgorot: amount,
      description: SITE_NAME,
      successUrl: `${SITE_URL}/thank-you?ref=${inserted.public_ref}`,
      failUrl: `${SITE_URL}/thank-you?ref=${inserted.public_ref}&failed=1`,
      webhookUrl: `${SITE_URL}/api/webhooks/${provider.name}`,
      donorEmail: input.email,
    });
    await one("update donations set provider_ref = $2, checkout_url = $3 where id = $1", [inserted.id, r.providerRef, r.redirectUrl]);
    return { ok: true, redirectUrl: r.redirectUrl };
  } catch (e) {
    log.error("checkout creation failed", { ref: inserted.public_ref, err: String(e) });
    await one("update donations set status = 'failed', failure_reason = 'provider_error' where id = $1 and status = 'pending'", [inserted.id]);
    return { ok: false, code: "provider_error", status: 502 };
  }
}

export type ApplyResult = "duplicate" | "unknown_ref" | "paid" | "already_paid" | "amount_mismatch" | "failed" | "ignored";

/**
 * The ONLY code path that marks a donation paid. Runs in one transaction together with the webhook-event insert, so a
 * crash can't leave an event "seen" but unapplied, and a retry can't double count.
 */
export async function applyPaymentEvent(provider: string, ev: VerifiedEvent): Promise<ApplyResult> {
  let emailTo: { id: string } | null = null;
  const result = await tx<ApplyResult>(async (c) => {
    const seen = await c.query("insert into webhook_events (provider, event_key) values ($1,$2) on conflict do nothing returning id", [provider, ev.eventKey]);
    if (!seen.rowCount) return "duplicate";

    const d = (await c.query("select id, status, amount_agorot from donations where public_ref = $1 and provider = $2 for update", [ev.publicRef, provider])).rows[0];
    if (!d) return "unknown_ref";

    let outcome: ApplyResult;
    if (ev.status === "paid") {
      if (["paid", "refunded", "partially_refunded"].includes(d.status)) outcome = "already_paid";
      else if (Number(d.amount_agorot) !== ev.amountAgorot) {
        await c.query("update donations set status='failed', failure_reason='amount_mismatch_review', provider_txn_id=$2 where id=$1", [d.id, ev.providerTxnId ?? null]);
        outcome = "amount_mismatch";
      } else {
        await c.query("update donations set status='paid', paid_at=now(), provider_txn_id=$2, fee_agorot=$3, failure_reason=null where id=$1", [d.id, ev.providerTxnId ?? null, ev.feeAgorot ?? null]);
        emailTo = { id: d.id };
        outcome = "paid";
      }
    } else if (d.status === "pending") {
      await c.query("update donations set status=$2, failure_reason=$3 where id=$1", [d.id, ev.status, ev.failureReason ?? ev.status]);
      outcome = "failed";
    } else outcome = "ignored";
    await c.query("update webhook_events set outcome=$3 where provider=$1 and event_key=$2", [provider, ev.eventKey, outcome]);
    return outcome;
  });

  if (result === "paid" && emailTo) void sendReceipt((emailTo as { id: string }).id);
  if (result === "amount_mismatch") log.warn("payment amount mismatch — needs manual review", { ref: ev.publicRef });
  return result;
}

async function sendReceipt(donationId: string) {
  // Claim the send atomically so concurrent/retried events can't send twice.
  const d = await one<{ donor_email: string; amount_agorot: number; public_ref: string; paid_at: Date }>(
    "update donations set receipt_email_sent_at = now() where id = $1 and receipt_email_sent_at is null and donor_email is not null returning donor_email, amount_agorot, public_ref, paid_at",
    [donationId],
  );
  if (!d) return;
  const ok = await sendDonationReceipt(d.donor_email, formatILS(d.amount_agorot), d.public_ref, d.paid_at);
  if (!ok) await one("update donations set receipt_email_sent_at = null where id = $1", [donationId]);
}

export async function getDonationStatus(ref: string) {
  if (!/^[a-f0-9]{32}$/.test(ref)) return null;
  return one<{ status: string; amount_agorot: number }>("select status, amount_agorot from donations where public_ref = $1", [ref]);
}
