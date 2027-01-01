import { z } from "zod";

// Non-secret identifiers verified against the owner's connected account.
export const WHOP_ACCOUNT_ID = "biz_vocFTr2HMsnyE9";
export const WHOP_PRODUCT_ID = "prod_XzN3IfErsPEuN";
export const WHOP_API_VERSION = "2026-12-30";
export const WHOP_REFERENCE = /^whp_[a-f0-9]{32}$/;

/** The saved business address ends with the country chosen during onboarding. */
export function isNigerianBusinessAddress(address: string | null | undefined): boolean {
  const parts = (address ?? "").split(",");
  const country = (parts[parts.length - 1] ?? "").toLowerCase().replace(/[^a-z]/g, "");
  return country === "nigeria" || country === "ng" || country === "federalrepublicofnigeria";
}

const money = z.object({ currency: z.string(), amount: z.string() });
export const whopPaymentSchema = z.object({
  id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
  account_id: z.string().nullable(),
  status: z.string(),
  currency: z.string(),
  paid_at: z.string().nullable(),
  checkout_configuration_id: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()).nullable(),
  subtotal: money.nullable(),
  total: money.nullable(),
  refunded_amount: money.nullable(),
});
export type WhopPayment = z.infer<typeof whopPaymentSchema>;
export type WhopOrder = {
  reference: string;
  accountId: string;
  amount: number;
  checkoutId: string;
};

function cents(raw: string): number | null {
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

export function matchesWhopOrder(payment: WhopPayment, order: WhopOrder): boolean {
  return payment.account_id === WHOP_ACCOUNT_ID &&
    payment.metadata?.["reference"] === order.reference &&
    payment.metadata?.["account_id"] === order.accountId &&
    payment.metadata?.["purpose"] === "credit_topup" &&
    payment.checkout_configuration_id === order.checkoutId;
}

export function isPaidWhopOrder(payment: WhopPayment, order: WhopOrder): boolean {
  const expected = Math.round(order.amount * 100);
  return matchesWhopOrder(payment, order) && expected > 0 &&
    payment.status === "paid" && !!payment.paid_at && payment.currency === "usd" &&
    payment.subtotal?.currency === "usd" && cents(payment.subtotal.amount) === expected &&
    payment.total?.currency === "usd" && (cents(payment.total.amount) ?? -1) >= expected &&
    (!payment.refunded_amount || (payment.refunded_amount.currency === "usd" && cents(payment.refunded_amount.amount) === 0));
}

export function whopPurchaseUrl(raw: string): string {
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.hostname !== "whop.com" || url.username || url.password) {
    throw new Error("Invalid payment checkout URL");
  }
  return url.toString();
}