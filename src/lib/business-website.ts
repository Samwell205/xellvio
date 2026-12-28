import { z } from "zod";
import { isPublicHostname } from "./public-host";

export const BUSINESS_INDUSTRIES = ["Agency / reseller","Automotive","Beauty, salon & spa","Construction","Education & training","Entertainment & events","Financial services","Fitness & wellness","Healthcare & medical","Home services / trades","Insurance","Legal services","Logistics & transportation","Manufacturing","Marketing & advertising","Media & publishing","Non-profit & charity","Professional services","Real estate","Religious organization","Restaurants & hospitality","Retail & ecommerce","Software & technology","Telecommunications","Travel & tourism","Other"];
export function businessWebsiteUrl(value: string) {
  const url = new URL(/^https?:\/\//i.test(value.trim()) ? value.trim() : `https://${value.trim()}`);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || (url.port && !['80','443'].includes(url.port)) || !isPublicHostname(url.hostname) || !url.hostname.includes('.')) throw new Error("Enter a public business website, e.g. mybusiness.com.");
  url.hash = "";
  return url.href;
}
const field = z.string().trim().max(500);
export const websiteDetailsSchema = z.object({
  legal_business_name: field,
  industry: field.refine((v) => !v || BUSINESS_INDUSTRIES.includes(v)),
  contact_email: field.refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)),
  phone: field,
  line1: field, line2: field, city: field, state: field, postcode: field, country: field,
});
export type WebsiteDetails = z.infer<typeof websiteDetailsSchema>;
/** Never overwrite an answer typed while the website was being read. */
export function fillMissing<T extends Record<string, string>>(current: T, suggestions: Partial<T>): T {
  const next = { ...current };
  for (const key of Object.keys(suggestions) as Array<keyof T>) {
    const value = suggestions[key];
    if (!next[key]?.trim() && value?.trim()) next[key] = value;
  }
  return next;
}
