import { ApiError } from "./errors";
import { getEnv } from "./env";

/** True when the shop is allowed to take online orders (ONLINE_ORDERING=on). Off by default. */
export function orderingEnabled(): boolean {
  return getEnv().ONLINE_ORDERING === "on";
}

/** Call at the top of every cart-changing, checkout and payment route. While ordering is off nothing can be bought. */
export function requireOrdering(): void {
  if (!orderingEnabled()) {
    throw new ApiError(403, "ORDERING_DISABLED", "Online ordering is not available. Please contact us on WhatsApp to place an order.");
  }
}
