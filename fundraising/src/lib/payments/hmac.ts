import { createHmac, timingSafeEqual } from "node:crypto";

export function signHmac(secret: string, body: string): string {
  return createHmac("sha256", secret).update(body).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Verifies hex HMAC-SHA256 of the raw body and (optionally) rejects stale timestamps to stop replays. */
export function verifyHmac(secret: string, body: string, signature: string | null, opts?: { timestampMs?: number; toleranceMs?: number; now?: number }): boolean {
  if (!secret || !signature) return false;
  if (!safeEqual(signHmac(secret, body), signature)) return false;
  if (opts?.timestampMs !== undefined) {
    const tol = opts.toleranceMs ?? 5 * 60_000;
    if (Math.abs((opts.now ?? Date.now()) - opts.timestampMs) > tol) return false;
  }
  return true;
}
