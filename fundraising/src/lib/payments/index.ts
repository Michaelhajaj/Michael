import { cardcomProvider } from "./cardcom";
import { mockProvider } from "./mock";
import type { PaymentProvider } from "./types";

export function getProvider(): PaymentProvider {
  const name = process.env.PAYMENT_PROVIDER ?? "mock";
  if (name === "mock") {
    if (process.env.NODE_ENV === "production") throw new Error("PAYMENT_PROVIDER=mock is forbidden in production");
    return mockProvider;
  }
  if (name === "cardcom") return cardcomProvider;
  throw new Error(`Unknown PAYMENT_PROVIDER "${name}"`);
}

/** True when payments could actually be taken (a real provider in production, or mock in dev). */
export function paymentsAvailable(): boolean {
  try { getProvider(); return true; } catch { return false; }
}
export type { PaymentProvider } from "./types";
