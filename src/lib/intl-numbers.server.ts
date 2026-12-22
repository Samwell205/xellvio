// International two-way numbers: purchase, use at send time, and upkeep.
// Charging is debit-only; a failed purchase is never charged, so nothing is
// ever refunded. Renewals are charged by SQL (charge_intl_number_renewals).
import { getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import {
  DEFAULT_RESTRICTED_COUNTRIES, INTL_NUMBER_DUE_NOW_USD, INTL_NUMBER_GRACE_DAYS, INTL_NUMBER_MONTHLY_USD,
  INTL_NUMBER_SETUP_USD, RESTRICTED_COUNTRY_MESSAGE, carrierDueNow, intlNumberRemovalAt, intlNumberUsable,
  parseRestrictedCountries, pickSellableOffer,
} from "./intl-numbers-rules";

const RESTRICTED_KEY = "intl_restricted_countries";
const PENDING_STALE_MS = 10 * 60 * 1000;

async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

let restrictedCache: { at: number; value: string[] } | null = null;
export async function restrictedCountries(fresh = false): Promise<string[]> {
  if (!fresh && restrictedCache && Date.now() - restrictedCache.at < 60_000) return restrictedCache.value;
  let value = [...DEFAULT_RESTRICTED_COUNTRIES];
  try {
    const { data, error } = await (await db()).from("platform_settings").select("value").eq("key", RESTRICTED_KEY).maybeSingle();
    if (!error && data) value = parseRestrictedCountries(data.value);
  } catch { /* keep the default list */ }
  restrictedCache = { at: Date.now(), value };
  return value;
}

export async function saveRestrictedCountries(countries: string[]): Promise<string[]> {
  const list = Array.from(new Set(parseRestrictedCountries(countries))).filter((c) => c !== "US" && c !== "CA").sort();
  const { error } = await (await db()).from("platform_settings")
    .upsert({ key: RESTRICTED_KEY, value: list }, { onConflict: "key" });
  if (error) throw new Error(error.message);
  restrictedCache = { at: Date.now(), value: list };
  return list;
}

export function countryOfNumber(e164: string): string | null {
  return parsePhoneNumberFromString(String(e164 ?? ""))?.country ?? null;
}

type HeldNumber = { phone: string; usable: boolean };
const numberCache = new Map<string, { at: number; value: HeldNumber | null }>();
/** The business's two-way number for a country and whether its fee is paid, remembered for 30 seconds. */
async function heldIntlNumber(accountId: string, country: string): Promise<HeldNumber | null> {
  const key = `${accountId}:${country}`;
  const hit = numberCache.get(key);
  if (hit && Date.now() - hit.at < 30_000) return hit.value;
  const { data, error } = await (await db()).from("intl_numbers")
    .select("phone_number,status,billing_status").eq("account_id", accountId).eq("country_code", country).eq("status", "active").maybeSingle();
  if (error) throw new Error(error.message);
  const value = data?.phone_number ? { phone: String(data.phone_number), usable: intlNumberUsable(data) } : null;
  if (numberCache.size > 500) numberCache.clear();
  numberCache.set(key, { at: Date.now(), value });
  return value;
}

export async function usableIntlNumber(accountId: string, country: string): Promise<string | null> {
  const held = await heldIntlNumber(accountId, country);
  return held?.usable ? held.phone : null;
}

/**
 * Decided on every international send: restricted countries are refused
 * before the carrier is called, and a paid-up two-way number replaces the
 * sender name so customers can reply.
 */
export async function intlSendPlan(accountId: string | undefined, to: string, requestedFrom?: string): Promise<{ restricted: boolean; unpaid: boolean; from: string | null }> {
  const country = countryOfNumber(to);
  const restricted = await restrictedCountries();
  if (!country) {
    // Unassigned ranges have no country; they are still refused when they sit
    // under a restricted country's dialling code (never for +1).
    const code = parsePhoneNumberFromString(String(to ?? ""))?.countryCallingCode;
    const blocked = Boolean(code) && code !== "1" && restricted.some((cc) => {
      try { return getCountryCallingCode(cc as CountryCode) === code; } catch { return false; }
    });
    return { restricted: blocked, unpaid: false, from: null };
  }
  if (restricted.includes(country)) return { restricted: true, unpaid: false, from: null };
  if (!accountId) return { restricted: false, unpaid: false, from: null };
  const held = await heldIntlNumber(accountId, country).catch(() => null);
  if (held?.usable) return { restricted: false, unpaid: false, from: held.phone };
  // An unpaid number never sends: with a saved sender name the message goes
  // one-way, but when the number itself is the only sender it is refused.
  return { restricted: false, unpaid: Boolean(held && requestedFrom === held.phone), from: null };
}

async function alertAdmins(title: string, body: string) {
  const { notifyAdmins } = await import("./local-number.server");
  await notifyAdmins(title, body);
}

export async function sellableCountry(country: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const cc = country.toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc) || cc === "US" || cc === "CA" || cc === "PR") return { ok: false, reason: "Two-way numbers here are for countries outside the USA and Canada." };
  if ((await restrictedCountries()).includes(cc)) return { ok: false, reason: RESTRICTED_COUNTRY_MESSAGE };
  const { data } = await (await db()).from("country_rates").select("active").eq("country_code", cc).maybeSingle();
  if (!data?.active) return { ok: false, reason: "Sending to this country is not available yet." };
  return { ok: true };
}

/** Whether a two-way number can be bought for the country right now. No number or cost details leave the server. */
export async function intlNumberAvailability(country: string): Promise<{ available: boolean; reason: string | null }> {
  const cc = country.toUpperCase();
  const allowed = await sellableCountry(cc);
  if (!allowed.ok) return { available: false, reason: allowed.reason };
  const { listAvailableNumbers } = await import("./infobip-numbers.server");
  const pick = pickSellableOffer(await listAvailableNumbers(cc));
  return pick ? { available: true, reason: null } : { available: false, reason: "No two-way numbers are available for this country right now. You can still send one-way." };
}

export async function buyIntlNumber(opts: { accountId: string; userId: string; country: string }): Promise<{ phone_number: string; replies_ready: boolean }> {
  const cc = opts.country.toUpperCase();
  const allowed = await sellableCountry(cc);
  if (!allowed.ok) throw new Error(allowed.reason);
  const admin = await db();

  const { data: open } = await admin.from("intl_numbers").select("id,status,created_at,phone_number")
    .eq("account_id", opts.accountId).eq("country_code", cc).in("status", ["pending", "active"]).maybeSingle();
  if (open?.status === "active") throw new Error(`You already have a two-way number for this country (${open.phone_number}).`);
  if (open?.status === "pending") {
    if (Date.now() - new Date(open.created_at).getTime() < PENDING_STALE_MS) throw new Error("A purchase for this country is already in progress. Please wait a minute.");
    await admin.from("intl_numbers").update({ status: "failed", failure_reason: "Purchase did not finish; needs a manual check." }).eq("id", open.id).eq("status", "pending");
    await alertAdmins("Two-way number needs a check", `An unfinished ${cc} number purchase for account ${opts.accountId} was closed. Check the carrier account for a number that was bought but not attached.`);
  }

  const { getBalance } = await import("./local-number.server");
  if ((await getBalance(opts.accountId)) < INTL_NUMBER_DUE_NOW_USD) {
    throw new Error(`Insufficient balance. A two-way number costs $${INTL_NUMBER_SETUP_USD.toFixed(2)} once plus $${INTL_NUMBER_MONTHLY_USD.toFixed(2)} for the first month ($${INTL_NUMBER_DUE_NOW_USD.toFixed(2)} due now).`);
  }

  const carrier = await import("./infobip-numbers.server");
  const pick = pickSellableOffer(await carrier.listAvailableNumbers(cc));
  if (!pick) throw new Error("No two-way numbers are available for this country right now. You can still send one-way.");
  const funds = await carrier.carrierBalanceUsd().catch(() => null);
  if (funds !== null && funds < carrierDueNow(pick)) {
    await alertAdmins("Two-way number sale blocked", `A tenant tried to buy a ${cc} number but the carrier balance ($${funds.toFixed(2)}) is below its cost ($${carrierDueNow(pick).toFixed(2)}). Add funds to the carrier account.`);
    throw new Error("Numbers are temporarily unavailable. Please try again later.");
  }

  const { data: claim, error: claimError } = await admin.from("intl_numbers").insert({
    account_id: opts.accountId, country_code: cc, status: "pending", created_by: opts.userId,
    setup_fee_usd: INTL_NUMBER_SETUP_USD, monthly_fee_usd: INTL_NUMBER_MONTHLY_USD,
    carrier_setup_usd: pick.setupUsd, carrier_monthly_usd: pick.monthlyUsd,
  }).select("id").single();
  if (claimError || !claim) throw new Error("A purchase for this country is already in progress. Please wait a minute.");

  let bought: { numberKey: string; number: string };
  try {
    bought = await carrier.purchaseNumber(pick.numberKey);
  } catch (e: any) {
    await admin.from("intl_numbers").update({ status: "failed", failure_reason: "Carrier did not complete the purchase." }).eq("id", claim.id);
    await alertAdmins("Two-way number purchase failed", `The carrier did not complete a ${cc} number purchase for account ${opts.accountId}. The tenant was not charged.`);
    throw new Error("Numbers are temporarily unavailable. Please try again later.");
  }
  const phone = `+${bought.number.replace(/^\+/, "")}`;

  const { error: debitError } = await admin.rpc("debit_account", {
    _account_id: opts.accountId, _amount: INTL_NUMBER_DUE_NOW_USD, _campaign_id: null,
    _description: `Two-way number ${phone} — one-time fee $${INTL_NUMBER_SETUP_USD.toFixed(2)} + first month $${INTL_NUMBER_MONTHLY_USD.toFixed(2)}`,
  });
  if (debitError) {
    // The tenant was not charged, so the number is handed back rather than kept.
    const cancelled = await carrier.cancelNumber(bought.numberKey).then(() => true).catch(() => false);
    await admin.from("intl_numbers").update({
      status: "failed", number_key: bought.numberKey, phone_number: phone,
      failure_reason: cancelled ? "Payment failed; number handed back." : "Payment failed; number still on the carrier account.",
    }).eq("id", claim.id);
    await alertAdmins("Two-way number not paid", `${phone} was bought for account ${opts.accountId} but the payment failed. ${cancelled ? "It was handed back to the carrier." : "It could NOT be handed back — cancel it on the carrier account."}`);
    throw new Error(/insufficient/i.test(debitError.message) ? "Insufficient balance. Add credit and try again." : "The payment could not be taken. You were not charged.");
  }

  const now = new Date();
  const renews = new Date(now); renews.setUTCMonth(renews.getUTCMonth() + 1);
  const { error: activateError } = await admin.from("intl_numbers").update({
    status: "active", billing_status: "current", phone_number: phone, number_key: bought.numberKey,
    charged_at: now.toISOString(), renews_at: renews.toISOString(),
  }).eq("id", claim.id);
  if (activateError) {
    await alertAdmins("Two-way number needs attaching", `${phone} was bought and paid for by account ${opts.accountId} but could not be saved: ${activateError.message}`);
    throw new Error("Your number was bought but needs a moment to appear. Our team has been alerted.");
  }
  numberCache.delete(`${opts.accountId}:${cc}`);
  await attachToBusiness(opts.accountId, cc, phone, bought.numberKey);

  let repliesReady = false;
  try {
    await carrier.forwardRepliesToUs(bought.numberKey);
    await admin.from("intl_numbers").update({ inbound_ready: true }).eq("id", claim.id);
    repliesReady = true;
  } catch { /* retried by the hourly upkeep */ }
  await alertAdmins("Two-way number sold", `${phone} (${cc}) sold to account ${opts.accountId} for $${INTL_NUMBER_DUE_NOW_USD.toFixed(2)}; carrier cost $${carrierDueNow(pick).toFixed(2)}.${repliesReady ? "" : " Reply forwarding is not set up yet and will be retried."}`);
  return { phone_number: phone, replies_ready: repliesReady };
}

/** Lets replies find the business, and gives the country a sender when it has none. */
async function attachToBusiness(accountId: string, cc: string, phone: string, numberKey: string) {
  const admin = await db();
  await admin.from("numbers").upsert({
    account_id: accountId, phone_number: phone, telnyx_number_id: numberKey, country_code: cc, number_type: "personal", status: "active",
  }, { onConflict: "phone_number" });
  const { data: existing } = await admin.from("sender_assets").select("id").eq("account_id", accountId).eq("country_code", cc).limit(1);
  if (!existing?.length) {
    const nowIso = new Date().toISOString();
    await admin.from("sender_assets").insert({
      account_id: accountId, country_code: cc, sender_kind: "local", phone_number: phone,
      verification_status: "verified", verified_at: nowIso, last_synced_at: nowIso,
    });
    await admin.from("accounts").update({ onboarding_status: "active" }).eq("id", accountId).eq("onboarding_status", "sender_pending");
  }
}

async function detachFromBusiness(accountId: string, phone: string) {
  const admin = await db();
  await admin.from("numbers").delete().eq("account_id", accountId).eq("phone_number", phone);
  await admin.from("sender_assets").delete().eq("account_id", accountId).eq("sender_kind", "local").eq("phone_number", phone);
}

/** Hourly: finish reply setup, warn about an unpaid fee once, and give up numbers unpaid past the grace period. */
export async function runIntlNumberUpkeep(limit = 50): Promise<{ repliesFixed: number; warned: number; released: number }> {
  const admin = await db();
  const carrier = await import("./infobip-numbers.server");
  const { sendBrandedEmail } = await import("./email/send-internal.server");
  let repliesFixed = 0, warned = 0, released = 0;

  const { data: unready } = await admin.from("intl_numbers").select("id,number_key")
    .eq("status", "active").eq("inbound_ready", false).not("number_key", "is", null).limit(limit);
  for (const row of unready ?? []) {
    try {
      await carrier.forwardRepliesToUs(row.number_key);
      await admin.from("intl_numbers").update({ inbound_ready: true }).eq("id", row.id);
      repliesFixed += 1;
    } catch { /* next hour */ }
  }

  const recipient = async (accountId: string) => {
    const { data } = await admin.from("accounts").select("email,contact_email,full_name").eq("id", accountId).maybeSingle();
    return { to: (data?.contact_email || data?.email || null) as string | null, firstName: String(data?.full_name ?? "").split(" ")[0] || "there" };
  };
  const { data: overdue } = await admin.from("intl_numbers")
    .select("id,account_id,phone_number,number_key,monthly_fee_usd,past_due_since,overdue_notice_stage")
    .eq("status", "active").eq("billing_status", "past_due").not("past_due_since", "is", null)
    .order("past_due_since", { ascending: true }).limit(limit);
  for (const row of overdue ?? []) {
    const removalAt = intlNumberRemovalAt(row.past_due_since);
    const fee = `$${Number(row.monthly_fee_usd).toFixed(2)}`;
    const day = new Date(row.past_due_since).toISOString().slice(0, 10);
    if (Date.now() < removalAt.getTime()) {
      if (Number(row.overdue_notice_stage) >= 1) continue;
      const { to, firstName } = await recipient(row.account_id);
      if (to) {
        const subject = `Monthly fee unpaid for your number ${row.phone_number}`;
        const when = removalAt.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
        const result = await sendBrandedEmail({
          templateName: "generic", recipientEmail: to, includeUnsubscribe: false,
          idempotencyKey: `intl-number-fee-${row.id}-${day}`,
          templateData: { designKey: "billing-review", eyebrow: "Billing", heading: "Your two-way number fee is unpaid", subject, preview: subject,
            body: `Hi ${firstName},\n\nThe ${fee} monthly fee for ${row.phone_number} could not be taken from your balance. Until it is paid, messages to that country go out one-way and replies are not received.\n\nIf the fee is still unpaid on ${when}, the number will be removed from your account. A removed number cannot be restored, and the price paid for it is not returned.\n\nAdd credit to your balance and the fee is taken automatically within the hour.\n\nXellvio Support`,
            ctaText: "Add credit", ctaUrl: "https://www.xellvio.com/app/billing" },
        });
        if (!result.success) continue;
      }
      await admin.from("intl_numbers").update({ overdue_notice_stage: 1 }).eq("id", row.id).eq("billing_status", "past_due");
      warned += 1;
      continue;
    }
    // Still unpaid after the grace period: hand the number back so it stops costing money.
    try { await carrier.cancelNumber(row.number_key); } catch { continue; }
    const { data: done } = await admin.from("intl_numbers").update({ status: "released", released_at: new Date().toISOString() })
      .eq("id", row.id).eq("status", "active").eq("billing_status", "past_due").select("id");
    if (!done?.length) continue;
    await detachFromBusiness(row.account_id, row.phone_number);
    released += 1;
    const { to, firstName } = await recipient(row.account_id);
    if (to) {
      const subject = `Your number ${row.phone_number} has been removed`;
      await sendBrandedEmail({
        templateName: "generic", recipientEmail: to, includeUnsubscribe: false, idempotencyKey: `intl-number-removed-${row.id}`,
        templateData: { designKey: "billing-review", eyebrow: "Billing", heading: "Your two-way number has been removed", subject, preview: subject,
          body: `Hi ${firstName},\n\nThe monthly fee for ${row.phone_number} stayed unpaid for ${INTL_NUMBER_GRACE_DAYS} days, so the number has been removed from your account. It can no longer send or receive messages for your business.\n\nYou can keep sending one-way, or buy a new two-way number at any time.\n\nXellvio Support`,
          ctaText: "Set up SMS", ctaUrl: "https://www.xellvio.com/app/setup-sms" },
      }).catch(() => null);
    }
    await alertAdmins("Two-way number removed", `${row.phone_number} was removed from account ${row.account_id} after ${INTL_NUMBER_GRACE_DAYS} unpaid days and handed back to the carrier.`);
  }
  return { repliesFixed, warned, released };
}
