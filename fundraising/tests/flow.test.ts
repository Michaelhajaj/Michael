// Integration tests against a REAL Postgres. Use a throw-away database whose name contains "test".
import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const url = process.env.DATABASE_URL ?? "";
const skip = !/test/.test(url) ? "set DATABASE_URL to a database whose name contains 'test'" : false;

let db: typeof import("../src/lib/db");
let don: typeof import("../src/lib/donations");
let camp: typeof import("../src/lib/campaign");
let rl: typeof import("../src/lib/rate-limit");
const input = (o: Record<string, unknown> = {}) => ({ amountShekels: 100, idempotencyKey: crypto.randomUUID(), name: "", showName: false, email: "t@example.invalid", message: "", showMessage: false, acceptTerms: true as const, website: "", ...o });
const refOf = async (key: string) => (await db.one<{ public_ref: string; id: string }>("select public_ref, id from donations where idempotency_key=$1", [key]))!;
const evt = (ref: string, o: Record<string, unknown> = {}) => ({ eventKey: crypto.randomUUID(), publicRef: ref, status: "paid" as const, amountAgorot: 10000, providerTxnId: "t_" + crypto.randomUUID(), feeAgorot: 250, ...o });

before(async () => {
  if (skip) return;
  db = await import("../src/lib/db"); don = await import("../src/lib/donations"); camp = await import("../src/lib/campaign"); rl = await import("../src/lib/rate-limit");
  await db.query("truncate donations, webhook_events, refunds, rate_limits cascade");
  await db.query("update campaign set donations_enabled = true, goal_net_agorot = 30000000");
});
after(async () => { if (!skip) await db.pool.end(); });

test("closed campaign refuses donations", { skip }, async () => {
  await db.query("update campaign set donations_enabled = false");
  const r = await don.createDonation(input());
  assert.deepEqual([r.ok, (r as any).code], [false, "closed"]);
  await db.query("update campaign set donations_enabled = true");
});

test("pending donation is NOT counted; verified webhook counts it exactly once", { skip }, async () => {
  const i = input();
  const r = await don.createDonation(i);
  assert.ok(r.ok);
  const { public_ref } = await refOf(i.idempotencyKey);
  assert.equal((await camp.getPublicStats()).raisedAgorot, 0);

  const e = evt(public_ref);
  assert.equal(await don.applyPaymentEvent("mock", e), "paid");
  assert.equal(await don.applyPaymentEvent("mock", e), "duplicate"); // same event replayed
  assert.equal(await don.applyPaymentEvent("mock", evt(public_ref)), "already_paid"); // different event, same donation
  const s = await camp.getPublicStats();
  assert.deepEqual([s.raisedAgorot, s.donationsCount], [10000, 1]);
});

test("same idempotency key never creates a second donation", { skip }, async () => {
  const i = input({ amountShekels: 72 });
  const a = await don.createDonation(i);
  const b = await don.createDonation(i);
  assert.ok(a.ok && b.ok && (a as any).redirectUrl === (b as any).redirectUrl);
  const n = await db.one<{ n: number }>("select count(*)::int n from donations where idempotency_key=$1", [i.idempotencyKey]);
  assert.equal(n!.n, 1);
  const c = await don.createDonation({ ...i, amountShekels: 500 });
  assert.equal((c as any).code, "key_reuse");
});

test("amount mismatch is not counted and is flagged", { skip }, async () => {
  const i = input({ amountShekels: 36 });
  await don.createDonation(i);
  const { public_ref } = await refOf(i.idempotencyKey);
  assert.equal(await don.applyPaymentEvent("mock", evt(public_ref, { amountAgorot: 9999999 })), "amount_mismatch");
  const d = await db.one<any>("select status, failure_reason from donations where public_ref=$1", [public_ref]);
  assert.deepEqual([d.status, d.failure_reason], ["failed", "amount_mismatch_review"]);
});

test("failed payment is not counted; late failure cannot undo a paid one", { skip }, async () => {
  const i = input({ amountShekels: 180 });
  await don.createDonation(i);
  const { public_ref, id } = await refOf(i.idempotencyKey);
  assert.equal(await don.applyPaymentEvent("mock", evt(public_ref, { status: "failed", amountAgorot: 18000 })), "failed");
  const before = (await camp.getPublicStats()).raisedAgorot;
  const j = input({ amountShekels: 360 });
  await don.createDonation(j);
  const p2 = (await refOf(j.idempotencyKey)).public_ref;
  await don.applyPaymentEvent("mock", evt(p2, { amountAgorot: 36000 }));
  assert.equal(await don.applyPaymentEvent("mock", evt(p2, { status: "failed", amountAgorot: 36000 })), "ignored");
  assert.equal((await camp.getPublicStats()).raisedAgorot, before + 36000);
  void id;
});

test("unknown reference is ignored safely", { skip }, async () => {
  assert.equal(await don.applyPaymentEvent("mock", evt("f".repeat(32))), "unknown_ref");
});

test("DB trigger: verified donation amount is immutable, cannot be unpaid or deleted", { skip }, async () => {
  const row = (await db.one<{ id: string }>("select id from donations where status='paid' limit 1"))!;
  await assert.rejects(db.query("update donations set amount_agorot = 1 where id=$1", [row.id]), /immutable/);
  await assert.rejects(db.query("update donations set status='pending' where id=$1", [row.id]), /cannot return/);
  await assert.rejects(db.query("delete from donations where id=$1", [row.id]), /cannot be deleted/);
});

test("messages: only paid + opted-in + approved appear; anonymous by default", { skip }, async () => {
  const i = input({ amountShekels: 100, message: "מזל טוב", showMessage: true, name: "דנה", showName: false });
  await don.createDonation(i);
  const { public_ref, id } = await refOf(i.idempotencyKey);
  assert.equal((await camp.getPublicMessages()).length, 0); // unpaid
  await don.applyPaymentEvent("mock", evt(public_ref));
  assert.equal((await camp.getPublicMessages()).length, 0); // paid but not approved
  await db.query("update donations set message_status='approved' where id=$1", [id]);
  const m = await camp.getPublicMessages();
  assert.equal(m.length, 1);
  assert.equal(m[0].who, "תורם/ת אנונימי/ת");
  assert.ok(!JSON.stringify(m).includes("דנה") && !JSON.stringify(m).includes("example.invalid"));
});

test("rate limiter blocks after the limit", { skip }, async () => {
  const res: boolean[] = [];
  for (let n = 0; n < 4; n++) res.push(await rl.rateLimit("t:" + Date.now(), 3, 60));
  const key = "t2:" + Date.now();
  const r2: boolean[] = [];
  for (let n = 0; n < 4; n++) r2.push(await rl.rateLimit(key, 3, 60));
  assert.deepEqual(r2, [true, true, true, false]);
});
