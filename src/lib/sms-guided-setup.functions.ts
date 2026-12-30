import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resolveActingAccount, assertPermission } from "@/lib/acting-account.server";
import { contactError, normalizeContactPhone, privacyError, splitCountries } from "./sms-guided-setup";

const GuidedInput = z.object({
  countries: z.array(z.string().length(2)).min(1).max(250),
  firstName: z.string().trim().max(80),
  lastName: z.string().trim().max(80),
  email: z.string().trim().max(200),
  phone: z.string().trim().max(40),
  privacyPolicyUrl: z.string().trim().max(500),
  acknowledged: z.boolean(),
});

/** What the guided setup needs to open: saved answers plus countries that cannot be chosen yet. */
export const getSmsGuidedSetup = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const acting = await resolveActingAccount(context.userId);
    assertPermission(acting, "setup_sms");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { restrictedCountriesFor } = await import("./uk-route.server");
    const [{ data: acct }, { data: senders }, restricted] = await Promise.all([
      supabaseAdmin.from("accounts")
        .select("email,full_name,contact_email,phone,legal_business_name,company,privacy_policy_url,sms_target_countries")
        .eq("id", acting.accountId).maybeSingle(),
      supabaseAdmin.from("sender_assets")
        .select("country_code,phone_number")
        .eq("account_id", acting.accountId).eq("sender_kind", "sender_id"),
      restrictedCountriesFor(acting.accountId),
    ]);
    const name = (acct?.full_name ?? "").trim().split(/\s+/).filter(Boolean);
    return {
      restricted,
      countries: acct?.sms_target_countries ?? [],
      firstName: name[0] ?? "",
      lastName: name.slice(1).join(" "),
      email: acct?.contact_email ?? acct?.email ?? "",
      phone: acct?.phone ?? "",
      businessName: acct?.legal_business_name ?? acct?.company ?? "",
      privacyPolicyUrl: acct?.privacy_policy_url ?? "",
      senderName: senders?.[0]?.phone_number ?? "",
    };
  });

/**
 * Saves the countries, company contact and privacy policy. Sender names are
 * saved separately through the existing sender-name action, and numbers still
 * go through their own verification, so nothing here switches sending on.
 */
export const saveSmsGuidedSetup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.input<typeof GuidedInput>) => GuidedInput.parse(input))
  .handler(async ({ data, context }) => {
    const acting = await resolveActingAccount(context.userId);
    assertPermission(acting, "setup_sms");
    const { restrictedCountriesFor } = await import("./uk-route.server");
    const split = splitCountries(data.countries, await restrictedCountriesFor(acting.accountId));
    const usable = [...split.number, ...split.sender_name];
    if (usable.length === 0) throw new Error("None of the chosen countries can be texted yet. Pick another country.");
    const contactProblem = contactError(data);
    if (contactProblem) throw new Error(contactProblem);
    const privacyProblem = privacyError(data.privacyPolicyUrl, data.acknowledged, split.number.length > 0);
    if (privacyProblem) throw new Error(privacyProblem);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("accounts").update({
      sms_target_countries: usable,
      full_name: `${data.firstName} ${data.lastName}`.trim(),
      contact_email: data.email,
      phone: normalizeContactPhone(data.phone),
      ...(data.privacyPolicyUrl ? { privacy_policy_url: data.privacyPolicyUrl } : {}),
    }).eq("id", acting.accountId);
    if (error) throw new Error("We couldn't save your details. Please try again.");
    return { ok: true, senderName: split.sender_name, number: split.number, skipped: split.unavailable };
  });
