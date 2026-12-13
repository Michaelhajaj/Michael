import { randomUUID } from "node:crypto";
import { SITE_URL } from "../config";
import { signHmac, verifyHmac } from "./hmac";
import type { PaymentProvider, VerifiedEvent } from "./types";

/**
 * DEVELOPMENT ONLY. Simulates a hosted payment page (/dev/mock-pay) that sends an HMAC-signed webhook to our own
 * endpoint, so the real webhook path (signature, idempotency, amount check) is exercised end to end.
 */
export const mockSecret = () => process.env.MOCK_WEBHOOK_SECRET ?? "dev-only-change-me";

export function buildMockWebhook(publicRef: string, amountAgorot: number, status: "paid" | "failed" | "cancelled") {
  const body = JSON.stringify({
    eventId: randomUUID(),
    ts: Date.now(),
    publicRef,
    status,
    amountAgorot,
    txnId: status === "paid" ? "mock_" + randomUUID() : undefined,
    feeAgorot: status === "paid" ? Math.round(amountAgorot * 0.025) : undefined,
    reason: status === "failed" ? "card_declined" : undefined,
  });
  return { body, signature: signHmac(mockSecret(), body) };
}

export const mockProvider: PaymentProvider = {
  name: "mock",
  isLive: false,
  async createCheckout(i) {
    const u = new URL("/dev/mock-pay", SITE_URL);
    u.searchParams.set("ref", i.publicRef);
    u.searchParams.set("amount", String(i.amountAgorot));
    return { redirectUrl: u.toString(), providerRef: "mock_" + i.publicRef.slice(0, 8) };
  },
  async verifyWebhook({ rawBody, headers }): Promise<VerifiedEvent | null> {
    let p: any;
    try { p = JSON.parse(rawBody); } catch { return null; }
    if (!verifyHmac(mockSecret(), rawBody, headers.get("x-mock-signature"), { timestampMs: Number(p?.ts) })) return null;
    if (typeof p.eventId !== "string" || typeof p.publicRef !== "string" || !Number.isInteger(p.amountAgorot)) return null;
    if (!["paid", "failed", "cancelled"].includes(p.status)) return null;
    return { eventKey: p.eventId, publicRef: p.publicRef, status: p.status, amountAgorot: p.amountAgorot, providerTxnId: p.txnId, feeAgorot: p.feeAgorot, failureReason: p.reason };
  },
  async refund() {
    return { providerRefundId: "mock_refund_" + randomUUID() };
  },
};
