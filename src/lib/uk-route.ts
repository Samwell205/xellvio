import { parsePhoneNumberFromString } from "libphonenumber-js";

// Owner decision 2026-12-30: UK texts go out through the business's own
// separate UK sub-account on the funded USA carrier account, for this one
// verified business only. Everyone else keeps the normal international rules.
export const UK_ROUTE_EMAIL = "samueldurosinmi69@gmail.com";
export const UK_SENDER_NAME_MESSAGE = "Set a UK sender name (up to 11 letters or numbers) before texting the UK.";
export const UK_ROUTE_UNAVAILABLE_MESSAGE = "UK texting is not set up for this business yet. Please contact support.";

export function isUkRouteIdentity(user: { email?: string | null; email_confirmed_at?: string | null } | null | undefined): boolean {
  return Boolean(user?.email_confirmed_at && user.email?.trim().toLowerCase() === UK_ROUTE_EMAIL);
}

/** Text messages to UK numbers only; picture messages keep their existing path. */
export function isUkSms(to: string, hasMedia = false): boolean {
  if (hasMedia) return false;
  const t = String(to ?? "").trim();
  if (!/^\+44\d{7,12}$/.test(t)) return false;
  const country = parsePhoneNumberFromString(t)?.country;
  return !country || country === "GB";
}

/** UK networks show a sender name of up to 11 letters, digits or spaces with at least one letter. */
export function ukSenderName(from: string | null | undefined): string | null {
  const name = String(from ?? "").trim();
  return /^(?=.*[A-Za-z])[A-Za-z0-9 ]{1,11}$/.test(name) ? name : null;
}

/** The countries a business cannot text: the UK is lifted only for the UK-route business. */
export function restrictedFor(restricted: readonly string[], ukRoute: boolean): string[] {
  return ukRoute ? restricted.filter((cc) => cc !== "GB") : [...restricted];
}
