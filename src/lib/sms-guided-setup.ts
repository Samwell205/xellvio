/**
 * Rules for the guided "Set up text messaging" steps, shared by the screens
 * and the server so both always agree on what can be saved.
 */
import { ALPHA_SENDER_REQUIRES_REGISTRATION_SET, ALPHA_SENDER_UNSUPPORTED_SET } from "./countries";

/** How a business can text a country: with its sender name, with a verified number, or not yet. */
export type CountryPath = "sender_name" | "number" | "unavailable";

export function countryPath(cc: string, restricted: readonly string[]): CountryPath {
  const code = cc.toUpperCase();
  if (ALPHA_SENDER_UNSUPPORTED_SET.has(code)) return "number";
  if (ALPHA_SENDER_REQUIRES_REGISTRATION_SET.has(code) || restricted.includes(code)) return "unavailable";
  return "sender_name";
}

export function splitCountries(countries: readonly string[], restricted: readonly string[]) {
  const out: Record<CountryPath, string[]> = { sender_name: [], number: [], unavailable: [] };
  for (const raw of new Set(countries.map((c) => c.toUpperCase()))) out[countryPath(raw, restricted)].push(raw);
  return out;
}

/** Same accepted formats as the business profile; returns +digits or null. */
export function normalizeContactPhone(raw: string): string | null {
  let phone = String(raw ?? "").trim().replace(/[\s().\-]/g, "");
  if (phone.startsWith("00")) phone = "+" + phone.slice(2);
  if (/^[0-9]{10}$/.test(phone)) phone = "+1" + phone;
  if (/^1[0-9]{10}$/.test(phone)) phone = "+" + phone;
  return /^\+[1-9][0-9]{6,14}$/.test(phone) ? phone : null;
}

export type GuidedContact = { firstName: string; lastName: string; email: string; phone: string };

export function contactError(c: GuidedContact): string | null {
  if (!c.firstName.trim()) return "Enter the contact's first name.";
  if (!c.lastName.trim()) return "Enter the contact's last name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) return "Enter a valid contact email.";
  if (!normalizeContactPhone(c.phone)) return "Enter a mobile number with its country code, e.g. +44 7700 900123.";
  return null;
}

/**
 * A privacy policy is required when a verified number is needed (phone
 * networks check it); for sender-name countries it can be added later.
 */
export function privacyError(url: string, acknowledged: boolean, required: boolean): string | null {
  const value = url.trim();
  if (!value) return required ? "Add the link to your privacy policy to continue." : null;
  if (!/^https:\/\/[^\s/]+\.[^\s/]+/.test(value)) return "The privacy policy link must start with https://";
  if (!acknowledged) return "Please confirm you will keep your privacy policy up to date.";
  return null;
}
