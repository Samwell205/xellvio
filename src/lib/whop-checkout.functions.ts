import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resolveBillingAccount } from "./billing-account.server";
import { priceCustomTopUp } from "./custom-topup";
import { WHOP_ACCOUNT_ID, WHOP_PRODUCT_ID, WHOP_REFERENCE, whopPurchaseUrl } from "./whop-payment";

export const getWhopAvailability = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const acting = await resolveBillingAccount(context.userId);
    const { whopConfigured, whopCountryAllowed, whopRequestCountry } = await import("./whop.server");
    if (!(await whopCountryAllowed(acting.accountId, await whopRequestCountry(getRequest()?.headers)))) return { available: false, reason: "nigeria" as const };
    if (!whopConfigured()) return { available: false, reason: "setup" as const };
    return { available: true, reason: "available" as const };
  });

export const createWhopCreditCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ packId: z.string().uuid().optional(), amount: z.number().optional() })
    .refine((d) => !!d.packId || d.amount !== undefined, "Choose a pack or amount"))
  .handler(async ({ data, context }) => {
    const acting = await resolveBillingAccount(context.userId);
    const { whopApi, whopConfigured, whopCountryAllowed, whopRequestCountry } = await import("./whop.server");
    if (!whopConfigured()) throw new Error("International card / bank payments are still being set up. Please use another payment method.");
    if (!(await whopCountryAllowed(acting.accountId, await whopRequestCountry(getRequest()?.headers)))) {
      throw new Error("International card / bank payments are not available for businesses in Nigeria. Please use Card / Bank or Crypto.");
    }
    let amount: number;
    let credits: number;
    let label: string;
    if (data.packId) {
      const { data: pack, error } = await context.supabase.from("credit_packs")
        .select("id,name,currency,price,credits,is_active").eq("id", data.packId).maybeSingle();
      if (error || !pack?.is_active || pack.currency !== "USD") throw new Error("Pack not available");
      amount = Number(pack.price);
      credits = Number(pack.credits);
      label = `${pack.name} — ${credits} credits`;
    } else {
      const priced = priceCustomTopUp(data.amount);
      amount = priced.amountUsd;
      credits = priced.credits;
      label = `${amount} USD balance top-up`;
    }
    const account = z.object({ id: z.string(), capabilities: z.object({ accept_card_payments: z.string() }), payment_controls: z.object({ checkout_limit: z.object({ currency: z.string(), amount: z.string() }).nullable() }) })
      .parse(await whopApi("/accounts/me"));
    if (account.id !== WHOP_ACCOUNT_ID || account.capabilities.accept_card_payments !== "active") throw new Error("International card payments are not available right now.");
    const limit = account.payment_controls.checkout_limit;
    if (limit?.currency === "usd" && amount > Number(limit.amount)) throw new Error(`This payment method currently accepts up to $${limit.amount}. Choose a smaller amount or another method.`);
    // A server-owned destination, never an arbitrary caller's Host/return URL.
    const origin = "https://xellvio.com";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = crypto.randomUUID();
    const reference = `whp_${id.replace(/-/g, "")}`;
    const { error: insertError } = await supabaseAdmin.from("payments").insert({
      id, account_id: acting.accountId, pack_id: data.packId ?? null, provider: "whop",
      provider_reference: reference, currency: "USD", amount, credits, status: "pending",
      metadata: { payer_user_id: context.userId, purpose: "credit_topup", label },
    });
    if (insertError) throw new Error("Could not save the payment. Please try again.");
    try {
      const checkout = z.object({ id: z.string(), account_id: z.string(), purchase_url: z.string() }).parse(await whopApi("/checkout_configurations", {
        account_id: WHOP_ACCOUNT_ID,
        variant: { product_id: WHOP_PRODUCT_ID, billing_type: "one_time", currency: "usd", initial_price: amount, title: label.slice(0, 80), visibility: "hidden" },
        metadata: { reference, account_id: acting.accountId, purpose: "credit_topup" },
        redirect_url: `${origin}/app/billing?ref=${reference}`,
      }));
      if (checkout.account_id !== WHOP_ACCOUNT_ID) throw new Error("Checkout account mismatch");
      const url = whopPurchaseUrl(checkout.purchase_url);
      const { error: saveError } = await supabaseAdmin.from("payments").update({ metadata: {
        payer_user_id: context.userId, purpose: "credit_topup", label, whop_checkout_id: checkout.id,
      } }).eq("id", id).eq("status", "pending");
      if (saveError) throw new Error("Could not save checkout details");
      return { url, reference };
    } catch (error) {
      await supabaseAdmin.from("payments").update({ status: "failed", admin_note: "International checkout could not start." }).eq("id", id).eq("status", "pending");
      throw error;
    }
  });

// Return-page checks only read our stored status; they never authorize credits.
export const verifyWhopPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ reference: z.string().regex(WHOP_REFERENCE) }))
  .handler(async ({ data, context }) => {
    const acting = await resolveBillingAccount(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: payment, error } = await supabaseAdmin.from("payments").select("status")
      .eq("account_id", acting.accountId).eq("provider", "whop").eq("provider_reference", data.reference).maybeSingle();
    if (error || !payment) throw new Error("Payment not found for this business.");
    return { status: payment.status === "paid" ? "success" as const : payment.status === "failed" || payment.status === "cancelled" ? "failed" as const : "pending" as const };
  });