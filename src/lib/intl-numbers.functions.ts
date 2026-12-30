import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { INTL_NUMBER_DUE_NOW_USD, INTL_NUMBER_MONTHLY_USD, INTL_NUMBER_SETUP_USD } from "./intl-numbers-rules";

const Country = z.object({ country: z.string().trim().regex(/^[A-Za-z]{2}$/) });

/** Prices, balance, the business's two-way numbers and the countries that cannot be sent to yet. */
export const getIntlMessaging = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { resolveActingAccount } = await import("./acting-account.server");
    const accountId = (await resolveActingAccount(context.userId)).accountId;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const m = await import("./intl-numbers.server");
    const { getBalance } = await import("./local-number.server");
    const [restricted, balance, rows, rates] = await Promise.all([
      (await import("./uk-route.server")).restrictedCountriesFor(accountId),
      getBalance(accountId),
      (supabaseAdmin as any).from("intl_numbers")
        .select("id,country_code,phone_number,status,billing_status,renews_at,inbound_ready,monthly_fee_usd")
        .eq("account_id", accountId).eq("status", "active").order("created_at", { ascending: true }),
      supabaseAdmin.from("country_rates").select("country_code").eq("active", true),
    ]);
    return {
      setup_fee_usd: INTL_NUMBER_SETUP_USD,
      monthly_fee_usd: INTL_NUMBER_MONTHLY_USD,
      due_now_usd: INTL_NUMBER_DUE_NOW_USD,
      balance,
      restricted,
      active_countries: (rates.data ?? []).map((r) => r.country_code).filter((c) => c !== "US" && c !== "CA" && c !== "PR"),
      numbers: (rows.data ?? []) as Array<{ id: string; country_code: string; phone_number: string; status: string; billing_status: string; renews_at: string | null; inbound_ready: boolean; monthly_fee_usd: number }>,
    };
  });

export const checkIntlNumberAvailability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => Country.parse(i))
  .handler(async ({ data, context }) => {
    const { resolveActingAccount } = await import("./acting-account.server");
    await resolveActingAccount(context.userId);
    const m = await import("./intl-numbers.server");
    try {
      return await m.intlNumberAvailability(data.country);
    } catch (e) {
      console.error("[intl-number] availability check threw", e instanceof Error ? `${e.name}: ${e.message}` : "unknown");
      return { available: false, reason: "Could not check availability right now. Please try again in a minute." };
    }
  });

/** Buys a two-way number for the country from the business's credit. */
export const purchaseIntlNumber = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => Country.extend({ confirmed: z.literal(true) }).parse(i))
  .handler(async ({ data, context }) => {
    const { resolveActingAccount, assertPermission } = await import("./acting-account.server");
    const acting = await resolveActingAccount(context.userId);
    assertPermission(acting, "setup_sms");
    const m = await import("./intl-numbers.server");
    return m.buyIntlNumber({ accountId: acting.accountId, userId: context.userId, country: data.country });
  });

export const adminGetRestrictedCountries = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _role: "admin" });
    if (!isAdmin) throw new Error("Admins only.");
    const m = await import("./intl-numbers.server");
    return { countries: await m.restrictedCountries(true) };
  });

export const adminSaveRestrictedCountries = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ countries: z.array(z.string().trim().regex(/^[A-Za-z]{2}$/)).max(250) }).parse(i))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _role: "admin" });
    if (!isAdmin) throw new Error("Admins only.");
    const m = await import("./intl-numbers.server");
    return { countries: await m.saveRestrictedCountries(data.countries) };
  });
