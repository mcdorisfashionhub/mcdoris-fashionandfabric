import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, publicSettings } from "../src/lib/settings";

const PROD_EMAIL = { EMAIL_PROVIDER: "resend", RESEND_API_KEY: "re_test", EMAIL_FROM: "McDoris <info@example.com>" };
const BASE = { MONGODB_URI: "mongodb://127.0.0.1/test", SESSION_SECRET: "x".repeat(40), APP_URL: "https://example.com" };
const saved = { ...process.env };

async function load(env: Record<string, string>) {
  vi.resetModules();
  for (const k of ["ONLINE_ORDERING", "PAYMENT_PROVIDER", "PAYPAL_PROVIDER", "NODE_ENV", "EMAIL_PROVIDER", "RESEND_API_KEY", "EMAIL_FROM"]) delete process.env[k];
  Object.assign(process.env, BASE, env);
  return { ordering: await import("../src/lib/ordering"), envMod: await import("../src/lib/env") };
}

beforeEach(() => vi.resetModules());
afterEach(() => {
  process.env = { ...saved };
});

describe("ONLINE_ORDERING switch", () => {
  it("is off unless it is set to on", async () => {
    const { ordering } = await load({});
    expect(ordering.orderingEnabled()).toBe(false);
  });
  it("refuses cart, checkout and payment requests with ORDERING_DISABLED while off", async () => {
    const { ordering } = await load({ ONLINE_ORDERING: "off" });
    expect(() => ordering.requireOrdering()).toThrowError(expect.objectContaining({ status: 403, code: "ORDERING_DISABLED" }));
  });
  it("lets requests through when on", async () => {
    const { ordering } = await load({ ONLINE_ORDERING: "on", PAYMENT_PROVIDER: "mock" });
    expect(ordering.orderingEnabled()).toBe(true);
    expect(() => ordering.requireOrdering()).not.toThrow();
  });
  it("refuses to be switched on with no payment system configured", async () => {
    const { envMod } = await load({ ONLINE_ORDERING: "on", PAYMENT_PROVIDER: "none", PAYPAL_PROVIDER: "none" });
    expect(() => envMod.getEnv()).toThrow();
  });
});

describe("launch without any payment system", () => {
  it("starts in production with PAYMENT_PROVIDER=none and ordering off (no keys needed)", async () => {
    const { envMod } = await load({ NODE_ENV: "production", PAYMENT_PROVIDER: "none", ...PROD_EMAIL });
    expect(envMod.getEnv().PAYMENT_PROVIDER).toBe("none");
    expect(envMod.getEnv().ONLINE_ORDERING).toBe("off");
  });
  it("still refuses mock payments in production", async () => {
    const { envMod } = await load({ NODE_ENV: "production", PAYMENT_PROVIDER: "mock", ...PROD_EMAIL });
    expect(() => envMod.getEnv()).toThrow();
  });
});

describe("public settings while ordering is off", () => {
  const on = { ...DEFAULT_SETTINGS, loyalty: { ...DEFAULT_SETTINGS.loyalty, enabled: true }, payments: { ...DEFAULT_SETTINGS.payments, zelle: { ...DEFAULT_SETTINGS.payments.zelle, enabled: true }, paypal: { ...DEFAULT_SETTINGS.payments.paypal, enabled: true } }, shipping: { ...DEFAULT_SETTINGS.shipping, pickup: { ...DEFAULT_SETTINGS.shipping.pickup, enabled: true } } };
  it("hides payment methods, loyalty, pickup and free-shipping offers", () => {
    const p = publicSettings(on, false);
    expect(p.ordering).toEqual({ enabled: false });
    expect(p.payments).toEqual({ zelle: false, paypal: false });
    expect(p.loyalty.enabled).toBe(false);
    expect(p.pickupEnabled).toBe(false);
    expect(p.freeShippingOverCents).toBeNull();
    expect(p.newsletter.welcomeOffer).toBeNull();
  });
  it("shows them when ordering is on, and still gives the WhatsApp number either way", () => {
    expect(publicSettings(on, true).payments).toEqual({ zelle: true, paypal: true });
    expect(publicSettings(on, false).store.whatsapp).toBe("+12409409615");
  });
});
