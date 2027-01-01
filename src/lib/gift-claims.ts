import { z } from "zod";
import { allCountries } from "country-region-data";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import { locationCountryIso } from "./business-location";

/** Customer Appreciation 2027 — rules shared by the gift page, the admin page and the server. */
export const GIFT_CAMPAIGN = "appreciation-2027";
export const GIFT_TITLE = "Xellvio Customer Appreciation 2027";
export const GIFT_TOKEN = /^[a-f0-9]{64}$/;
export const GIFT_SITE = "https://xellvio.com";

export const SHIRT_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;
export const SHIRT_COLORS = ["Black", "White"] as const;

export const GIFT_ITEMS = [
  { name: "Xellvio customized T-shirt", detail: "In your size and color, finished with your chosen name." },
  { name: "Xellvio customized tumbler", detail: "Keeps drinks hot or cold through the working day." },
  { name: "Xellvio customized cap", detail: "Made to match the rest of your package." },
  { name: "Xellvio customized notebook and pen", detail: "For the plans you are making for 2027." },
  { name: "Xellvio customized appreciation letter", detail: "A personal thank-you from the Xellvio team." },
] as const;

export const GIFT_STATUSES = ["invited", "claimed", "preparing", "shipped", "delivered"] as const;
export type GiftStatus = (typeof GIFT_STATUSES)[number];
export const GIFT_STATUS_LABEL: Record<GiftStatus, string> = {
  invited: "Awaiting claim",
  claimed: "Claimed",
  preparing: "Being prepared",
  shipped: "On its way",
  delivered: "Delivered",
};

export const GIFT_COUNTRIES: string[] = allCountries.map((c) => c[0]).sort((a, b) => a.localeCompare(b, "en"));

export function giftUrl(token: string): string {
  return `${GIFT_SITE}/gift/${token}`;
}

export function giftDashboardNotice(
  row: { account_id: string; campaign: string; token: string; first_name: string; status: string; claimed_at: string | null } | null,
  accountId: string,
  isOwner: boolean,
) {
  if (!isOwner || !row || row.account_id !== accountId || row.campaign !== GIFT_CAMPAIGN || !GIFT_TOKEN.test(row.token)) return null;
  return { token: row.token, firstName: row.first_name, claimed: row.claimed_at !== null, status: row.status };
}

const line = (max: number) => z.string().trim().min(1).max(max);

export const giftClaimSchema = z
  .object({
    fullName: line(100),
    customName: line(24),
    shirtSize: z.enum(SHIRT_SIZES),
    shirtColor: z.enum(SHIRT_COLORS),
    addressLine1: line(120),
    addressLine2: z.string().trim().max(120).default(""),
    city: line(80),
    region: line(80),
    postalCode: line(20),
    country: line(80),
    phone: z.string().trim().min(6).max(24),
  })
  .superRefine((v, ctx) => {
    const iso = locationCountryIso(v.country);
    if (!iso) {
      ctx.addIssue({ code: "custom", path: ["country"], message: "Choose a country from the list." });
      return;
    }
    const parsed = parsePhoneNumberFromString(v.phone, iso as CountryCode);
    if (!parsed?.isPossible()) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Enter a phone number the courier can reach you on." });
    }
  });
export type GiftClaimInput = z.infer<typeof giftClaimSchema>;

/** A gift can be claimed exactly once. */
export function canClaimGift(row: { claimed_at: string | null }): boolean {
  return row.claimed_at === null;
}

/** Delivery progress only exists for a claimed gift, and a claimed gift never returns to "awaiting claim". */
export function adminStatusAllowed(claimed: boolean, status: GiftStatus): boolean {
  return claimed ? status !== "invited" : status === "invited";
}

export function safeTrackingUrl(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}
