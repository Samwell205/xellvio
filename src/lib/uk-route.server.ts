import { isUkRouteIdentity, restrictedFor } from "./uk-route";

const TTL = 60_000;
const cache = new Map<string, { at: number; value: boolean }>();

/** True only for the owner-chosen business, identified by its verified owner email. Fails closed. */
export async function hasUkRoute(accountId: string | null | undefined): Promise<boolean> {
  if (!accountId) return false;
  const hit = cache.get(accountId);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  let value = false;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin.auth.admin.getUserById(accountId);
    value = !result.error && isUkRouteIdentity(result.data.user);
  } catch { value = false; }
  if (cache.size > 500) cache.clear();
  cache.set(accountId, { at: Date.now(), value });
  return value;
}

/** Restricted countries as they apply to one business. */
export async function restrictedCountriesFor(accountId: string | null | undefined): Promise<string[]> {
  const { restrictedCountries } = await import("./intl-numbers.server");
  const [restricted, uk] = await Promise.all([restrictedCountries(), hasUkRoute(accountId)]);
  return restrictedFor(restricted, uk);
}
