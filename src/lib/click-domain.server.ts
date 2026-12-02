// Per-tenant branded click domain for tracked short links.
//
// Carriers score the link domain heavily. Every tenant sharing one
// xellvio.com/r/… domain means one tenant's spammy campaign hurts everyone's
// delivery. An admin can give a tenant its own domain (e.g. links.mybrand.com)
// which must be connected to this project as a custom domain so /r/<code>
// resolves there.

/** Dedicated short-link domain so tenant SMS links never show the main site domain. */
export const SHARED_CLICK_BASE = "https://xlvio.com";

/** Older shared link origins that still resolve; recognised but no longer issued. */
export const LEGACY_CLICK_BASES = ["https://xellvio.com", "https://www.xellvio.com", "https://link.xellvio.com"];

/** Fallback origin used when a tenant has no branded domain. */
export function defaultClickBase(): string {
  return SHARED_CLICK_BASE;
}

/** Normalise admin input ("Links.Brand.com/", "https://links.brand.com") to an origin. */
export function normalizeClickDomain(input: string | null | undefined): string | null {
  const raw = (input ?? "").trim();
  if (!raw) return null;
  const host = raw
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .trim()
    .toLowerCase();
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host)) return null;
  return host;
}

/**
 * Origin that tracked links for this account should be built on.
 * Falls back to the shared platform origin.
 */
export async function clickBaseUrl(accountId: string | null | undefined): Promise<string> {
  const fallback = defaultClickBase();
  if (!accountId) return fallback;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("accounts")
      .select("click_domain")
      .eq("id", accountId)
      .maybeSingle();
    const host = normalizeClickDomain((data as { click_domain?: string | null } | null)?.click_domain);
    return host ? `https://${host}` : fallback;
  } catch {
    return fallback;
  }
}
