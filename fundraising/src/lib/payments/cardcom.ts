/**
 * ⚠️ SKELETON — NOT VERIFIED AGAINST THE LIVE CARDCOM API. ⚠️
 * Written from memory of Cardcom's "LowProfile" hosted-page flow (API v11). Before going live you MUST:
 *  1. open Cardcom's current developer documentation and confirm every endpoint / field name below;
 *  2. test in Cardcom's test terminal;
 *  3. confirm what they actually offer for webhook authenticity and refunds.
 *
 * Security design (independent of exact field names): Cardcom's webhook body is NEVER trusted. The webhook only tells
 * us a LowProfileId; we then call Cardcom server-to-server (GetLpResult) with our credentials and use ONLY that
 * response. A secret token in the webhook URL (constant-time compared) filters random traffic.
 * Card data never touches our servers: the donor enters it on Cardcom's hosted page.
 */
import { requireEnv } from "../config";
import { safeEqual } from "./hmac";
import type { PaymentProvider, VerifiedEvent } from "./types";

const BASE = process.env.CARDCOM_BASE_URL ?? "https://secure.cardcom.solutions/api/v11";

const creds = () => ({ TerminalNumber: Number(requireEnv("CARDCOM_TERMINAL_NUMBER")), ApiName: requireEnv("CARDCOM_API_NAME") });

async function call(path: string, body: Record<string, unknown>) {
  const res = await fetch(`${BASE}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`cardcom_http_${res.status}`);
  return (await res.json()) as any;
}

export const cardcomProvider: PaymentProvider = {
  name: "cardcom",
  isLive: true,
  async createCheckout(i) {
    const token = requireEnv("CARDCOM_WEBHOOK_TOKEN");
    const webhook = new URL(i.webhookUrl);
    webhook.searchParams.set("s", token);
    const r = await call("/LowProfile/Create", {
      ...creds(),
      Operation: "ChargeOnly",
      Amount: i.amountAgorot / 100,
      ISOCoinId: 1, // ILS
      Language: "he",
      ReturnValue: i.publicRef, // we get this back; contains no personal data
      SuccessRedirectUrl: i.successUrl,
      FailedRedirectUrl: i.failUrl,
      WebHookUrl: webhook.toString(),
      ProductName: i.description,
    });
    if (r.ResponseCode !== 0 || !r.Url || !r.LowProfileId) throw new Error("cardcom_create_failed");
    return { redirectUrl: r.Url, providerRef: String(r.LowProfileId) };
  },
  async verifyWebhook({ rawBody, url }): Promise<VerifiedEvent | null> {
    const s = url.searchParams.get("s") ?? "";
    if (!safeEqual(s, requireEnv("CARDCOM_WEBHOOK_TOKEN"))) return null;
    let lpId: string | undefined;
    try { lpId = JSON.parse(rawBody)?.LowProfileId; } catch { return null; }
    if (!lpId || typeof lpId !== "string") return null;

    // Authoritative server-to-server lookup — the only data we trust.
    const r = await call("/LowProfile/GetLpResult", { ...creds(), ApiPassword: process.env.CARDCOM_API_PASSWORD, LowProfileId: lpId });
    const publicRef = r.ReturnValue;
    if (typeof publicRef !== "string") return null;
    const approved = r.ResponseCode === 0 && (r.TranzactionId ?? r.TranzactionInfo?.TranzactionId);
    const amount = Math.round(Number(r.TranzactionInfo?.Amount ?? r.Amount ?? 0) * 100);
    return {
      eventKey: `lp:${lpId}:${approved ? "ok" : "fail"}`,
      publicRef,
      status: approved ? "paid" : "failed",
      amountAgorot: amount,
      providerTxnId: approved ? String(r.TranzactionId ?? r.TranzactionInfo?.TranzactionId) : undefined,
      failureReason: approved ? undefined : `cardcom_code_${r.ResponseCode}`,
    };
  },
  async refund(i) {
    // TODO(verify against Cardcom docs): refund endpoint & parameters.
    const r = await call("/Transactions/RefundByTransactionId", { ...creds(), ApiPassword: process.env.CARDCOM_API_PASSWORD, TransactionId: Number(i.providerTxnId), PartialSum: i.amountAgorot / 100 });
    if (r.ResponseCode !== 0) throw new Error("cardcom_refund_failed");
    return { providerRefundId: String(r.NewTranzactionId ?? r.TranzactionId ?? "unknown") };
  },
};
