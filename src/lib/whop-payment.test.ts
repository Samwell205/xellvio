import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { WHOP_ACCOUNT_ID, isNigerianBusinessAddress, isPaidWhopOrder, whopPurchaseUrl } from "./whop-payment";
import type { WhopPayment } from "./whop-payment";
import { verifyWhopSignature } from "./whop.server";

const order = { reference: `whp_${"a".repeat(32)}`, accountId: "business-a", amount: 25, checkoutId: "ch_example" };
const money = (amount: string) => ({ currency: "usd", amount });
const payment: WhopPayment = {
  id: "pay_example", account_id: WHOP_ACCOUNT_ID, status: "paid", currency: "usd", paid_at: "2027-01-01T00:00:00Z",
  checkout_configuration_id: order.checkoutId,
  metadata: { reference: order.reference, account_id: order.accountId, purpose: "credit_topup" },
  subtotal: money("25.00"), total: money("25.00"), refunded_amount: money("0.00"),
};

describe("Whop availability by business country", () => {
  it("blocks Nigerian business addresses, including common country formats", () => {
    expect(isNigerianBusinessAddress("12 Allen Avenue, Ikeja, Lagos 100271, Nigeria")).toBe(true);
    expect(isNigerianBusinessAddress("12 Allen Avenue, Ikeja, Lagos, NG")).toBe(true);
    expect(isNigerianBusinessAddress("12 Allen Avenue, Ikeja, Lagos, Federal Republic of Nigeria")).toBe(true);
  });
  it("keeps the option available for other countries and incomplete addresses", () => {
    expect(isNigerianBusinessAddress("10 Downing Street, London, United Kingdom")).toBe(false);
    expect(isNigerianBusinessAddress("123 Main Street, Austin, TX, United States")).toBe(false);
    expect(isNigerianBusinessAddress(null)).toBe(false);
  });
});

describe("Whop top-ups alongside existing payments", () => {
  it("accepts only the full saved USD top-up for the matching business and checkout", () => {
    expect(isPaidWhopOrder(payment, order)).toBe(true);
  });
  it("rejects payments belonging to a different business", () => {
    expect(isPaidWhopOrder({ ...payment, metadata: { ...payment.metadata, account_id: "business-b" } }, order)).toBe(false);
  });
  it("rejects a different merchant or checkout even when the amount is right", () => {
    expect(isPaidWhopOrder({ ...payment, account_id: "biz_other" }, order)).toBe(false);
    expect(isPaidWhopOrder({ ...payment, checkout_configuration_id: "ch_other" }, order)).toBe(false);
  });
  it("does not credit a pending or failed payment", () => {
    expect(isPaidWhopOrder({ ...payment, status: "pending" }, order)).toBe(false);
    expect(isPaidWhopOrder({ ...payment, status: "uncollectible" }, order)).toBe(false);
  });
  it("rejects short, discounted, non-USD and refunded payments", () => {
    expect(isPaidWhopOrder({ ...payment, subtotal: money("24.99") }, order)).toBe(false);
    expect(isPaidWhopOrder({ ...payment, total: money("20.00") }, order)).toBe(false);
    expect(isPaidWhopOrder({ ...payment, currency: "eur" }, order)).toBe(false);
    expect(isPaidWhopOrder({ ...payment, refunded_amount: money("1.00") }, order)).toBe(false);
  });
  it("does not use an arbitrary external URL for checkout", () => {
    expect(whopPurchaseUrl("https://whop.com/checkout/ch_example")).toContain("whop.com/checkout");
    expect(() => whopPurchaseUrl("https://whop.com.evil.test/checkout")).toThrow();
    expect(() => whopPurchaseUrl("javascript:alert(1)")).toThrow();
  });
});

describe("Whop signed notifications", () => {
  const body = '{"type":"payment.succeeded"}';
  const secret = "test-only-webhook-key";
  const now = Date.parse("2027-01-01T00:00:00Z");
  const timestamp = String(now / 1000);
  const headers = new Headers({ "webhook-id": "msg_example", "webhook-timestamp": timestamp });
  headers.set("webhook-signature", `v1,${createHmac("sha256", secret).update(`msg_example.${timestamp}.${body}`).digest("base64")}`);
  it("accepts a signed raw body using the full UTF-8 key", () => {
    expect(verifyWhopSignature(body, headers, secret, now)).toBe(true);
  });
  it("rejects tampering and missing signatures", () => {
    expect(verifyWhopSignature(`${body} `, headers, secret, now)).toBe(false);
    expect(verifyWhopSignature(body, new Headers(), secret, now)).toBe(false);
  });
  it("rejects replays outside the five-minute window", () => {
    expect(verifyWhopSignature(body, headers, secret, now + 301_000)).toBe(false);
  });
});