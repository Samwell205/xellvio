// International two-way numbers (owner decision 2026-12-22): a business buys a
// number for a country outside USA/Canada so customers can reply. Prices are
// the owner's; the carrier cost must stay below them.
export const INTL_NUMBER_SETUP_USD = 50;
export const INTL_NUMBER_MONTHLY_USD = 30;
export const INTL_NUMBER_DUE_NOW_USD = INTL_NUMBER_SETUP_USD + INTL_NUMBER_MONTHLY_USD;
/** Days an unpaid monthly fee is tolerated before the number is given up. */
export const INTL_NUMBER_GRACE_DAYS = 7;
/** Countries the international route cannot send to until its own approval is granted. */
export const DEFAULT_RESTRICTED_COUNTRIES: readonly string[] = ["GB"];
export const RESTRICTED_COUNTRY_MESSAGE =
  "Sending to this country is not available yet. It needs an approval that is still in progress.";

export type CarrierNumberOffer = {
  numberKey: string;
  number: string;
  type: string;
  capabilities: string[];
  shared: boolean;
  additionalSetupRequired: boolean;
  setupUsd: number;
  monthlyUsd: number;
  firstMonthUsd: number;
  currency: string;
};

/**
 * A number is sold only when it is a dedicated SMS long number that needs no
 * extra registration and costs us less than the tenant pays, both up front and
 * every month.
 */
export function isSellableOffer(o: CarrierNumberOffer): boolean {
  if (o.type !== "VIRTUAL_LONG_NUMBER" || o.shared || o.additionalSetupRequired) return false;
  if (!o.capabilities.includes("SMS")) return false;
  if (o.currency !== "USD") return false;
  if (![o.setupUsd, o.monthlyUsd, o.firstMonthUsd].every((n) => Number.isFinite(n) && n >= 0)) return false;
  if (!/^[1-9]\d{6,14}$/.test(o.number) || !o.numberKey) return false;
  return o.monthlyUsd < INTL_NUMBER_MONTHLY_USD && o.setupUsd + o.firstMonthUsd < INTL_NUMBER_DUE_NOW_USD;
}

/** Cheapest sellable number, so the same choice is made on every request. */
export function pickSellableOffer(offers: CarrierNumberOffer[]): CarrierNumberOffer | null {
  const ok = offers.filter(isSellableOffer)
    .sort((a, b) => (a.setupUsd + a.firstMonthUsd) - (b.setupUsd + b.firstMonthUsd) || a.monthlyUsd - b.monthlyUsd || a.number.localeCompare(b.number));
  return ok[0] ?? null;
}

export function carrierDueNow(o: CarrierNumberOffer): number {
  return o.setupUsd + o.firstMonthUsd;
}

/** A two-way number is used only while it is active and its monthly fee is paid. */
export function intlNumberUsable(row: { status?: string | null; billing_status?: string | null; phone_number?: string | null }): boolean {
  return row.status === "active" && row.billing_status === "current" && Boolean(row.phone_number);
}

export function intlNumberRemovalAt(pastDueSince: string | Date): Date {
  return new Date(new Date(pastDueSince).getTime() + INTL_NUMBER_GRACE_DAYS * 86_400_000);
}

export function parseRestrictedCountries(value: unknown): string[] {
  if (value == null || value === "") return [...DEFAULT_RESTRICTED_COUNTRIES];
  let list: unknown = value;
  if (typeof value === "string") {
    try { list = JSON.parse(value); } catch { list = value.split(","); }
  }
  if (!Array.isArray(list)) return [...DEFAULT_RESTRICTED_COUNTRIES];
  return list.map((c) => String(c).trim().toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c));
}
