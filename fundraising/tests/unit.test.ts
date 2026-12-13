import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "../src/lib/csv";
import { _redactForTest } from "../src/lib/logger";
import { formatILS, percent } from "../src/lib/money";
import { can } from "../src/lib/permissions";
import { signHmac, verifyHmac } from "../src/lib/payments/hmac";
import { mockProvider, buildMockWebhook } from "../src/lib/payments/mock";
import { donationSchema } from "../src/lib/validation";

test("percent is clamped and rounded", () => {
  assert.equal(percent(150, 100), 100);
  assert.equal(percent(0, 0), 0);
  assert.equal(percent(1, 3), 33.3);
});
test("formatILS", () => assert.match(formatILS(36000), /360/));

test("csv neutralises formula injection and quotes", () => {
  const out = toCsv([["=HYPERLINK(\"x\")", "+1", "a,b", "ok"]]);
  assert.ok(out.includes("'=HYPERLINK"));
  assert.ok(out.includes("'+1"));
  assert.ok(out.includes('"a,b"'));
});

test("hmac: valid, tampered, wrong secret, stale", () => {
  const body = '{"a":1}';
  const sig = signHmac("s", body);
  assert.equal(verifyHmac("s", body, sig), true);
  assert.equal(verifyHmac("s", body + " ", sig), false);
  assert.equal(verifyHmac("other", body, sig), false);
  assert.equal(verifyHmac("s", body, null), false);
  assert.equal(verifyHmac("s", body, sig, { timestampMs: Date.now() - 10 * 60_000 }), false);
  assert.equal(verifyHmac("s", body, sig, { timestampMs: Date.now() }), true);
});

test("mock webhook verification rejects forged signatures", async () => {
  const { body, signature } = buildMockWebhook("a".repeat(32), 10000, "paid");
  const url = new URL("http://x/api/webhooks/mock");
  const ok = await mockProvider.verifyWebhook({ rawBody: body, headers: new Headers({ "x-mock-signature": signature }), url });
  assert.equal(ok?.status, "paid");
  const forged = await mockProvider.verifyWebhook({ rawBody: body.replace("10000", "99999999"), headers: new Headers({ "x-mock-signature": signature }), url });
  assert.equal(forged, null);
  assert.equal(await mockProvider.verifyWebhook({ rawBody: body, headers: new Headers(), url }), null);
});

test("permissions matrix", () => {
  assert.equal(can("viewer", "export"), false);
  assert.equal(can("editor", "refund"), false);
  assert.equal(can("admin", "refund"), true);
  assert.equal(can("admin", "manage_users"), false);
  assert.equal(can("owner", "manage_users"), true);
});

test("logger redacts sensitive keys", () => {
  const r = _redactForTest({ ref: "abc", donor_email: "a@b.c", nested: { password: "x", n: 1 } }) as any;
  assert.equal(r.ref, "abc");
  assert.equal(r.donor_email, "[redacted]");
  assert.equal(r.nested.password, "[redacted]");
});

test("donation validation", () => {
  const base = { amountShekels: 100, idempotencyKey: crypto.randomUUID(), email: "A@B.com", acceptTerms: true };
  const ok = donationSchema.safeParse(base);
  assert.ok(ok.success && ok.data.email === "a@b.com");
  assert.equal(donationSchema.safeParse({ ...base, amountShekels: 5 }).success, false);
  assert.equal(donationSchema.safeParse({ ...base, amountShekels: 99999999 }).success, false);
  assert.equal(donationSchema.safeParse({ ...base, amountShekels: 10.5 }).success, false);
  assert.equal(donationSchema.safeParse({ ...base, acceptTerms: false }).success, false);
  assert.equal(donationSchema.safeParse({ ...base, website: "bot" }).success, false);
  assert.equal(donationSchema.safeParse({ ...base, message: "x".repeat(501) }).success, false);
});

test("mock provider is forbidden in production", async () => {
  const { getProvider } = await import("../src/lib/payments");
  const prev = process.env.NODE_ENV;
  (process.env as any).NODE_ENV = "production";
  process.env.PAYMENT_PROVIDER = "mock";
  try { assert.throws(() => getProvider(), /forbidden in production/); } finally { (process.env as any).NODE_ENV = prev; }
});
