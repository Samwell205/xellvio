// UK sending account (owner decision 2026-12-30): the UK-route business sends
// its UK texts from its own separate sub-account on the funded carrier
// account, never from the sub-account that holds its USA number and never
// from the parent. Sending only reads the saved account; creating it is a
// deliberate one-time setup step. Its key is read from the funded parent like
// every other number account. Tenant-facing errors never name the provider.

const API = "https://api.twilio.com/2010-04-01";
const basic = (sid: string, tok: string) => "Basic " + Buffer.from(`${sid}:${tok}`).toString("base64");

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin as any;
}

const TTL = 5 * 60_000;
const cache = new Map<string, { at: number; value: { sid: string; token: string } }>();

/** The business's own UK sending account, or null when none is set up. Never creates one. */
export async function ukLineFor(accountId: string): Promise<{ sid: string; token: string } | null> {
  const hit = cache.get(accountId);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const db = await admin();
  const { data } = await db.from("tenant_uk_subaccounts").select("subaccount_sid").eq("account_id", accountId).maybeSingle();
  const sid = data?.subaccount_sid;
  if (!sid || sid === process.env["TWILIO_ACCOUNT_SID"]) return null;
  // Same key lookup as every other number account: read from the funded parent.
  const { lineTokenFor } = await import("./twilio-lines.server");
  const token = await lineTokenFor(sid);
  if (!token) return null;
  const value = { sid, token };
  if (cache.size > 200) cache.clear();
  cache.set(accountId, { at: Date.now(), value });
  return value;
}

/** One-time setup: creates the UK sending account for the UK-route business. Safe to repeat. */
export async function ensureUkSubaccount(accountId: string): Promise<{ sid: string; created: boolean }> {
  const { hasUkRoute } = await import("./uk-route.server");
  if (!(await hasUkRoute(accountId))) throw new Error("UK texting is not open for this business.");
  const existing = await ukLineFor(accountId);
  if (existing) return { sid: existing.sid, created: false };
  const parentSid = process.env["TWILIO_ACCOUNT_SID"];
  const parentToken = process.env["TWILIO_AUTH_TOKEN"];
  if (!parentSid || !parentToken) throw new Error("UK sending setup is temporarily unavailable.");
  const db = await admin();
  // Claim the row first so two setups can never create two accounts.
  const { error: claimError } = await db.from("tenant_uk_subaccounts").insert({ account_id: accountId });
  if (claimError) {
    const { data: row } = await db.from("tenant_uk_subaccounts").select("subaccount_sid").eq("account_id", accountId).maybeSingle();
    if (!row || row.subaccount_sid) throw new Error("UK sending setup is already in progress. Please retry shortly.");
  }
  const name = `xellvio-uk-${accountId}`;
  const auth = basic(parentSid, parentToken);
  // A setup that was interrupted after the carrier created the account is adopted, not repeated.
  const found = await fetch(`${API}/Accounts.json?FriendlyName=${encodeURIComponent(name)}&Status=active`, { headers: { Authorization: auth }, signal: AbortSignal.timeout(15000) });
  const list: any = await found.json().catch(() => ({}));
  if (!found.ok) throw new Error("The UK sending account could not be checked. Please try again.");
  let sid: string | undefined = list?.accounts?.find((a: any) => a?.friendly_name === name && a?.sid !== parentSid)?.sid;
  const created = !sid;
  if (!sid) {
    const res = await fetch(`${API}/Accounts.json`, {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ FriendlyName: name }),
      signal: AbortSignal.timeout(15000),
    });
    const j: any = await res.json().catch(() => ({}));
    if (!res.ok || !j?.sid) {
      console.error(`[uk-subaccount] create failed ${res.status}: ${JSON.stringify({ code: j?.code, message: j?.message }).slice(0, 300)}`);
      throw new Error("The UK sending account could not be created. Please try again.");
    }
    sid = j.sid;
  }
  const { data: saved, error } = await db.from("tenant_uk_subaccounts")
    .update({ subaccount_sid: sid, updated_at: new Date().toISOString() })
    .eq("account_id", accountId).is("subaccount_sid", null).select("subaccount_sid");
  if (error || !saved?.length) throw new Error("The UK sending account could not be saved.");
  return { sid: sid!, created };

}
