import { parsePhoneNumberFromString } from "libphonenumber-js";

/** All SMS outside the USA and Canada, including UK and other +1 countries. MMS is unchanged. */
export function isInfobipDestination(to: string, opts: { hasMedia?: boolean } = {}): boolean {
  if (opts.hasMedia) return false;
  const t = String(to ?? "").trim();
  if (!/^\+[1-9]\d{7,14}$/.test(t)) return false;
  if (!t.startsWith("+1")) return true;
  const country = parsePhoneNumberFromString(t)?.country;
  return Boolean(country && country !== "US" && country !== "CA");
}

/** New IDs identify their receipt connection without guessing from current settings. */
export function isInfobipMessageId(id: string): boolean {
  return id.startsWith("xlv-ib-");
}

/**
 * Delivery-report status groups: ACCEPTED, UNDELIVERABLE, REJECTED, DELIVERED,
 * EXPIRED, PENDING. Unknown groups stay non-terminal ("sent") so a late final
 * receipt can still land.
 */
export function mapInfobipStatus(groupName: string | undefined, statusName?: string): "sent" | "delivered" | "delivery_failed" {
  const g = String(groupName ?? statusName ?? "").toUpperCase();
  if (g === "DELIVERED") return "delivered";
  if (g === "UNDELIVERABLE" || g === "REJECTED" || g === "EXPIRED") return "delivery_failed";
  return "sent";
}
