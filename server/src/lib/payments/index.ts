import { getEnv } from "../env";
import { createCheckout } from "./clover";
import { createMockCheckout } from "./mock";
import type { PaymentOrder, PaymentSession } from "./types";

export type { PaymentOrder, PaymentSession } from "./types";

export const providerName = (): "clover" | "mock" | "none" => getEnv().PAYMENT_PROVIDER;

export function createPaymentSession(order: PaymentOrder): Promise<PaymentSession> {
  const p = providerName();
  if (p === "none") throw new Error("No payment provider is configured (PAYMENT_PROVIDER=none).");
  return p === "clover" ? createCheckout(order) : createMockCheckout(order);
}
