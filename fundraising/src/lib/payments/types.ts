export type CheckoutInput = {
  publicRef: string;
  amountAgorot: number;
  description: string;
  successUrl: string;
  failUrl: string;
  webhookUrl: string;
  donorEmail?: string;
};
export type CheckoutResult = { redirectUrl: string; providerRef: string };

/** A webhook that has passed authenticity checks. Only these may change donation state. */
export type VerifiedEvent = {
  eventKey: string; // unique per provider event -> idempotency
  publicRef: string;
  status: "paid" | "failed" | "cancelled";
  amountAgorot: number;
  providerTxnId?: string;
  feeAgorot?: number;
  failureReason?: string;
};

export interface PaymentProvider {
  readonly name: string;
  /** false for the mock provider. Donations can't be switched on in production unless true. */
  readonly isLive: boolean;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  /** Returns null if the request is not authentic. Must never trust unauthenticated body data. */
  verifyWebhook(req: { rawBody: string; headers: Headers; url: URL }): Promise<VerifiedEvent | null>;
  refund(input: { providerTxnId: string; amountAgorot: number; publicRef: string }): Promise<{ providerRefundId: string }>;
}
